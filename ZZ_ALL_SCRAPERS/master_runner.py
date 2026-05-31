import subprocess

print("Running Freshershunt")

subprocess.run(
    ["python", "main.py"],
    cwd="Z_freshershunt_scraper",
    check=True
)

print("Running FresherOffCampus")

subprocess.run(
    ["python", "main.py"],
    cwd="Z_FresherOffCampus_scraping",
    check=True
)

print("Running OffCampus")

subprocess.run(
    ["python", "scraper.py"],
    cwd="Z_offcampus_scraping",
    check=True
)

print("Sending Telegram")

subprocess.run(
    ["python", "master_sender.py"],
    check=True
)