const mongoose = require("mongoose");

async function inspect() {
    let conn;

    try {
        conn = await mongoose.createConnection(
            process.env.ATLAS_URI,
            { serverSelectionTimeoutMS: 15000 }
        ).asPromise();

        const client = conn.getClient();

        console.log("\n--- CONNECTED ATLAS CLUSTER ---");
        console.log("Host:", conn.host);

        try {
            const result = await client.db("admin").admin().listDatabases({ nameOnly: true });

            console.log("\n--- DATABASES FOUND ---");

            for (const database of result.databases) {
                console.log("\nDatabase:", database.name);

                const db = client.db(database.name);
                const collections = await db.listCollections().toArray();

                for (const collection of collections) {
                    const count = await db.collection(collection.name).countDocuments();
                    console.log(`  ${collection.name}: ${count} documents`);
                }
            }
        } catch (error) {
            console.log("Database listing permission unavailable:", error.message);

            for (const name of ["telemedicine", "test"]) {
                const db = client.db(name);
                const collections = await db.listCollections().toArray();

                console.log("\nDatabase:", name);

                for (const collection of collections) {
                    const count = await db.collection(collection.name).countDocuments();
                    console.log(`  ${collection.name}: ${count} documents`);
                }
            }
        }
    } catch (error) {
        console.error("Inspection failed:", error.message);
        process.exitCode = 1;
    } finally {
        if (conn) await conn.close();
    }
}

inspect();
