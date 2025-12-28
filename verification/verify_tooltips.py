from playwright.sync_api import sync_playwright
import time
import json

def verify_grimoire_tooltips():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context()
        page = context.new_page()

        # Inject fake local storage to simulate saved posts
        # Set avatar to empty string to avoid next/image domain config error
        fake_grimoire = [
            {
                "uri": "at://did:plc:example/app.bsky.feed.post/123",
                "cid": "bafyreib",
                "author": {
                    "did": "did:plc:example",
                    "handle": "example.bsky.social",
                    "displayName": "Example User",
                    "avatar": ""
                },
                "record": {
                    "text": "This is a test post.",
                    "createdAt": "2023-10-27T10:00:00Z"
                },
                "text": "This is a test post.",
                "planet_label": "Mars",
                "embedding_vibe": [0.1, 0.2, 0.3]
            }
        ]

        # We navigate first to set the domain for local storage
        page.goto("http://localhost:3000/grimoire")

        # Now set the local storage
        page.evaluate(f"""
            localStorage.setItem('aurascopes-grimoire', '{json.dumps(fake_grimoire)}');
        """)

        # Reload to pick up the local storage
        page.reload()

        # Wait for the card to appear
        print("Waiting for content...")
        try:
             page.wait_for_selector("text=This is a test post.", timeout=10000)
        except Exception as e:
             print("Content not found. Taking debug screenshot.")
             page.screenshot(path="verification/debug_not_found.png")
             raise e

        # Hover over the "View on Bluesky" button (MessageCircle icon)
        # We use aria-label to find it, which verifies our change worked!
        view_button = page.locator('button[aria-label="View on Bluesky"]')
        if view_button.count() > 0:
            print("Found 'View on Bluesky' button via aria-label.")
            view_button.hover()
            page.wait_for_timeout(1000) # Wait for tooltip
            page.screenshot(path="verification/tooltip_view.png")
            print("Screenshot saved to verification/tooltip_view.png")
        else:
            print("Could not find 'View on Bluesky' button.")

        # Hover over the "Remove" button
        remove_button = page.locator('button[aria-label="Remove from Grimoire"]')
        if remove_button.count() > 0:
            print("Found 'Remove from Grimoire' button via aria-label.")
            remove_button.hover()
            page.wait_for_timeout(1000) # Wait for tooltip
            page.screenshot(path="verification/tooltip_remove.png")
            print("Screenshot saved to verification/tooltip_remove.png")
        else:
             print("Could not find 'Remove from Grimoire' button.")

        browser.close()

if __name__ == "__main__":
    verify_grimoire_tooltips()
