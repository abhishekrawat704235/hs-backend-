import app from './server.js';

const port = Number(process.env.PORT || 5000);
app.listen(port, () => {
  console.info(`High Skill Taekwondo API listening on port ${port}`);
});