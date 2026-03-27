//db connection - backend talk to databse
const {Pool} = require("pg");
const pool = new Pool ({
    user: "fidha-ismail",
    host: "localhost",
    database: "soc_db",
    password: "1234",//
    port: 5432,
});
module.exports = pool;