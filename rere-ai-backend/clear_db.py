"""Run once to wipe all data from the database."""
import asyncio
import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv()

MONGODB_URI = os.getenv("MONGODB_URI", "")
MONGODB_DB_NAME = os.getenv("MONGODB_DB_NAME", "rere_ai")


async def clear():
    if not MONGODB_URI:
        print("ERROR: MONGODB_URI not set in .env")
        return

    client = AsyncIOMotorClient(MONGODB_URI, serverSelectionTimeoutMS=5000)
    db = client[MONGODB_DB_NAME]

    r1 = await db.returns.delete_many({})
    r2 = await db.upload_jobs.delete_many({})
    r3 = await db.reason_cache.delete_many({})

    print(f"returns      deleted: {r1.deleted_count}")
    print(f"upload_jobs  deleted: {r2.deleted_count}")
    print(f"reason_cache deleted: {r3.deleted_count}")
    print("Done — database is clean.")

    client.close()


asyncio.run(clear())
