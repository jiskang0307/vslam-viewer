const express = require("express");
const sql = require("mssql");
const router = express.Router();

const config = {
  user: "sa",
  password: "12qw12qw",
  server: "host.docker.internal",
  database: "testDB",
  options: { trustServerCertificate: true }
};

router.get("/", async (req, res) => {
  try {
    const pool = await sql.connect(config);
    const result = await pool.request().query("SELECT * FROM CameraPoses");
    res.json(result.recordset);
  } catch (err) {
    console.error("DB 조회 오류:", err);
    res.status(500).send("Internal Server Error");
  }
});

module.exports = router;
