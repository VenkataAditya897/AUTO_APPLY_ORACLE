import asyncio
from scraper import TechUpriseScraper

async def main():
    scraper = TechUpriseScraper()
    await scraper.run()

if __name__ == "__main__":
    asyncio.run(main())
