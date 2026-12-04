const mongoose = require("mongoose");

async function verify() {
    let conn;

    try {
        conn = await mongoose.createConnection(
            process.env.ATLAS_URI,
            {
                dbName: "telemedicine",
                serverSelectionTimeoutMS: 15000
            }
        ).asPromise();

        const users = await conn.db.collection("users").countDocuments();
        const appointments = await conn.db.collection("appointments").countDocuments();

        console.log("\n--- ATLAS DATABASE VERIFICATION ---");
        console.log("Database: telemedicine");
        console.log("Users:", users);
        console.log("Appointments:", appointments);
        console.log("Total:", users + appointments);

    } catch (error) {
        console.error("Verification failed:", error.message);
        process.exitCode = 1;
    } finally {
        if (conn) await conn.close();
    }
}

verify();
