import subprocess

PYTHON = "/home/ubuntu/AUTO_APPLY_ORACLE/backend-server/venv/bin/python"

print("Running Freshershunt")
subprocess.run([PYTHON, "main.py"], cwd="Z_freshershunt_scraper", check=True)

print("Running FresherOffCampus")
subprocess.run([PYTHON, "main.py"], cwd="Z_FresherOffCampus_scraping", check=True)

print("Running OffCampus")
subprocess.run([PYTHON, "scraper.py"], cwd="Z_offcampus_scraping", check=True)

print("Sending Telegram")
subprocess.run([PYTHON, "master_sender.py"], check=True)
