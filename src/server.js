const { createApp } = require("./app");
const port = process.env.PORT || 3000;
createApp().listen(port, () => console.log(`api-idempotency-demo listening on ${port}`));
