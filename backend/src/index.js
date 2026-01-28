import express from "express";
import cors from "cors";
import { pool } from "./db.js";

const app = express();
const port = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/draws", async (_req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, draw_id, lucky_number, winner, prize, drawn_at FROM draw_history ORDER BY drawn_at DESC"
    );
    res.json({ data: result.rows });
  } catch (error) {
    console.error("Database error:", error);
    res.status(500).json({ error: "Failed to load draw history" });
  }
});

app.post("/draws", async (req, res) => {
  const { drawId, luckyNumber, winner, prize, drawnAt } = req.body || {};
  if (
    typeof drawId !== "number" ||
    typeof luckyNumber !== "number" ||
    typeof prize !== "string"
  ) {
    return res.status(400).json({ error: "Invalid payload" });
  }
  // 处理 winner：如果是零地址或空字符串，设为 null
  let winnerValue = winner;
  if (!winner || winner === "0x0000000000000000000000000000000000000000" || winner === "") {
    winnerValue = null;
  }
  const drawnAtValue = drawnAt || new Date().toISOString();
  try {
    await pool.query(
      "INSERT INTO draw_history (draw_id, lucky_number, winner, prize, drawn_at) VALUES ($1, $2, $3, $4, $5)",
      [drawId, luckyNumber, winnerValue, prize, drawnAtValue]
    );
    console.log(`Saved draw history: drawId=${drawId}, luckyNumber=${luckyNumber}, winner=${winnerValue || "null"}, prize=${prize}`);
    res.json({ ok: true });
  } catch (error) {
    console.error("Database error:", error);
    res.status(500).json({ error: "Failed to save draw history" });
  }
});

app.listen(port, () => {
  console.log(`Backend listening on port ${port}`);
});
