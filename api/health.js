module.exports = (req, res) => {
  res.json({
    status: 'healthy',
    service: 'SQL Query Formatter',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
};
