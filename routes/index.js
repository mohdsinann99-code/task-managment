const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  if (req.session && req.session.userId) {
    return res.redirect('/dashboard');
  }
  return res.render('index', {
    title: 'Organize Your Academic Journey',
  });
});

module.exports = router;
