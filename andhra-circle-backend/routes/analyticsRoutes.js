const express = require("express");
const router = express.Router();
const { recordPortalView } = require("../controllers/analyticsController");

router.post("/portal-view", recordPortalView);

module.exports = router;
