import { Router, type IRouter } from "express";
import {
  CreateForecastBody,
  CreateForecastResponse,
  GetForecastResultsResponse,
  GetModelPerformanceResponse,
  GetSalesSummaryQueryParams,
  GetSalesSummaryResponse,
  UploadDatasetBody,
  UploadDatasetResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

type DemoRow = {
  date: string;
  product: string;
  category: string;
  quantity: number;
  price: number;
  sales: number;
};

const demoRows: DemoRow[] = Array.from({ length: 90 }, (_, index) => {
  const date = new Date(Date.UTC(2024, 5, 1 + index));
  const weekdayFactor = date.getUTCDay() === 0 || date.getUTCDay() === 6 ? 1.16 : 1;
  const base = 18000 + index * 85 + Math.sin(index / 4) * 1250;
  const sales = Math.round(base * weekdayFactor);
  return {
    date: date.toISOString().slice(0, 10),
    product: index % 3 === 0 ? "Apex Wireless Headphones" : index % 3 === 1 ? "Orbit Smartwatch" : "Nova Charging Hub",
    category: index % 3 === 0 ? "Audio" : index % 3 === 1 ? "Wearables" : "Accessories",
    quantity: Math.max(1, Math.round(sales / 1850)),
    price: 1850,
    sales,
  };
});

const modelPerformance = [
  { model: "Linear Regression", mae: 1240, mse: 2140000, rmse: 1462, r2: 0.84, status: "available" as const },
  { model: "Random Forest", mae: 980, mse: 1450000, rmse: 1204, r2: 0.9, status: "recommended" as const },
  { model: "XGBoost", mae: 1060, mse: 1580000, rmse: 1257, r2: 0.89, status: "available" as const },
  { model: "ARIMA", mae: 1380, mse: 2330000, rmse: 1526, r2: 0.82, status: "available" as const },
  { model: "LSTM", mae: 1120, mse: 1690000, rmse: 1300, r2: 0.88, status: "training" as const },
];

function toDateLabel(date: Date) {
  return date.toISOString().slice(0, 10);
}

function daysForPeriod(period: string) {
  switch (period) {
    case "7d":
      return 7;
    case "90d":
      return 90;
    case "6m":
      return 180;
    case "1y":
      return 365;
    default:
      return 30;
  }
}

function makeForecast(period: string, model: string, startDate: string) {
  const days = daysForPeriod(period);
  const seed = demoRows[demoRows.length - 1].sales;
  const points = Array.from({ length: Math.min(days, 30) }, (_, index) => {
    const date = new Date(`${startDate}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + index);
    const predictedSales = Math.round(seed * (1.02 + index * 0.004) + Math.sin(index / 2) * 580);
    const spread = Math.round(predictedSales * 0.085);
    return {
      date: toDateLabel(date),
      predictedSales,
      lowerBound: predictedSales - spread,
      upperBound: predictedSales + spread,
    };
  });

  return {
    forecastId: `demo-${period}-${model}`,
    model,
    period,
    expectedGrowth: 17.3,
    confidenceInterval: 8.5,
    summary: `The ${model.replaceAll("-", " ")} model expects sales to build steadily over the next ${period === "30d" ? "30 days" : period}. Weekend demand remains the strongest signal in this demo dataset.`,
    points,
  };
}

router.post("/upload", (req, res) => {
  const parsed = UploadDatasetBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ error: parsed.error.flatten() }, "Invalid dataset upload payload");
    res.status(400).json({ error: "Provide a fileName and UTF-8 csvData payload." });
    return;
  }

  const lines = parsed.data.csvData.trim().split(/\r?\n/).filter(Boolean);
  const records = Math.max(0, lines.length - 1);
  const preview = demoRows.slice(0, Math.min(5, records || 5));
  const result = UploadDatasetResponse.parse({
    datasetId: `dataset-${Date.now()}`,
    fileName: parsed.data.fileName,
    records,
    missingValues: 0,
    status: records > 0 ? "valid" : "invalid",
    preview,
    statistics: {
      totalSales: demoRows.reduce((total, row) => total + row.sales, 0),
      averageDailySales: Math.round(demoRows.reduce((total, row) => total + row.sales, 0) / demoRows.length),
      totalOrders: demoRows.reduce((total, row) => total + row.quantity, 0),
      topProduct: "Apex Wireless Headphones",
    },
  });
  req.log.info({ fileName: parsed.data.fileName, records }, "Dataset processed");
  res.json(result);
});

router.get("/sales-summary", (req, res) => {
  const range = GetSalesSummaryQueryParams.parse(req.query).range ?? "30d";
  const rangeDays = range === "7d" ? 7 : range === "90d" ? 90 : range === "1y" ? 90 : 30;
  const history = demoRows.slice(-rangeDays);
  const historyTrend = history.map((row) => ({
    date: row.date,
    historical: row.sales,
    forecast: null,
    lowerBound: null,
    upperBound: null,
  }));
  const forecast = makeForecast("30d", "random-forest", toDateLabel(new Date("2024-08-30T00:00:00Z")));
  const data = GetSalesSummaryResponse.parse({
    totalSales: 1712400,
    averageDailySales: 19027,
    totalOrders: 924,
    forecastedSales: 582400,
    salesGrowth: 12.5,
    bestSellingProduct: "Apex Wireless Headphones",
    trend: [...historyTrend, ...forecast.points.slice(0, 15).map((point) => ({
      date: point.date,
      historical: null,
      forecast: point.predictedSales,
      lowerBound: point.lowerBound,
      upperBound: point.upperBound,
    }))],
  });
  res.json(data);
});

router.post("/forecast", (req, res) => {
  const parsed = CreateForecastBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ error: parsed.error.flatten() }, "Invalid forecast payload");
    res.status(400).json({ error: "Forecast period, start date, and model are required." });
    return;
  }
  const result = CreateForecastResponse.parse(
    makeForecast(parsed.data.period, parsed.data.model, parsed.data.startDate),
  );
  req.log.info({ model: parsed.data.model, period: parsed.data.period }, "Forecast generated");
  res.json(result);
});

router.get("/model-performance", (_req, res) => {
  res.json(GetModelPerformanceResponse.parse(modelPerformance));
});

router.get("/forecast-results", (_req, res) => {
  res.json(
    GetForecastResultsResponse.parse(
      makeForecast("30d", "random-forest", toDateLabel(new Date("2024-08-30T00:00:00Z"))),
    ),
  );
});

export default router;