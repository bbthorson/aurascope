
from playwright.sync_api import sync_playwright
import time
import json

def verify_grimoire():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context()
        page = context.new_page()

        # Inject data into localStorage for the domain
        # Since localStorage is per-domain, we need to navigate there first.
        # But if we navigate to /grimoire directly, it might be empty initially.
        # We can use page.add_init_script to prepopulate localStorage before any script runs.

        saved_posts = [
            {
                "uri": "at://did:plc:ragtjsm2j2vknwkz3zp4oxrd/app.bsky.feed.post/3kju2x4q4lk2m",
                "text": "The stars align in mysterious ways. Mars is energetic today.",
                "created_at": "2023-10-27T10:00:00.000Z",
                "planet_label": "Mars",
                "vibe_score": 0.9,
                "author": {
                    "handle": "mars_lover.bsky.social",
                    "displayName": "Mars Lover",
                    "avatar": "https://placehold.co/100x100/red/white"
                }
            },
            {
                "uri": "at://did:plc:ragtjsm2j2vknwkz3zp4oxrd/app.bsky.feed.post/3kju2x4q4lk2n",
                "text": "Venus brings love and beauty. Enjoy the harmony.",
                "created_at": "2023-10-27T11:00:00.000Z",
                "planet_label": "Venus",
                "vibe_score": 0.85,
                "author": {
                    "handle": "venus_vibes.bsky.social",
                    "displayName": "Venus Vibes",
                    "avatar": "https://placehold.co/100x100/pink/white"
                }
            }
        ]

        # Use init script to set localStorage
        init_script = f"""
            localStorage.setItem('aurascopes-grimoire', '{json.dumps(saved_posts)}');
        """
        page.add_init_script(init_script)

        # Navigate to the Grimoire page
        try:
            page.goto("http://localhost:3000/grimoire")
            page.wait_for_selector("text=Grimoire", timeout=10000)

            # Wait for cards to appear
            page.wait_for_selector("text=The stars align in mysterious ways")
            page.wait_for_selector("text=Venus brings love and beauty")

            # Take screenshot
            page.screenshot(path="verification/grimoire_page.png")
            print("Screenshot taken successfully.")

        except Exception as e:
            print(f"Error: {e}")
            page.screenshot(path="verification/error.png")
        finally:
            browser.close()

if __name__ == "__main__":
    verify_grimoire()
