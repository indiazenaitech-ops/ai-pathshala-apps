# Test: play Ludo on two phones (about 5 minutes)

**Before you start:** ask Claude "Is the new version online, and are the rules for live rooms published?" Start only when both are yes.

**You need:** phone A (yours) and phone B (somebody else's), both with internet. On phone A use Chrome or Safari, not a page opened inside WhatsApp.
If a page is not in English, choose English at the top.

| | Do this | You should see |
|---|---|---|
| 1 | Phone A: open `https://apnipathshala.ai/apps/ludo/?live=1` | Three choices above the board. The third is **Everyone on their own phone** |
| 2 | Tap **Everyone on their own phone** | Three steps. Step 1 is "Sign in once with Google" |
| 3 | Tap **Sign in with Google to host** and choose your account | Step 2, "Send the link" |
| 4 | Type your name, tap **Get the link** | **Send on WhatsApp**, a square picture and a room code of 6 digits |
| 5 | Tap **Send on WhatsApp**, send it to phone B, then come back to the game | "1 of 4 is here" |
| 6 | Phone B: open the link in WhatsApp | "(your name) invites you to play: Ludo" |
| 7 | Phone B: type a name, tap **Join** | B: "You are in". A: "2 of 4 are here" |
| 8 | Phone A: tap **Start the game** | The same board on both phones |
| 9 | Play two turns each: tap the dice when your name is shown | Each throw also appears on the other phone. Nothing moves before somebody throws a 6: that is Ludo |
| 10 | Phone A: tap the small button with the room code above the board, then **Lock, close or delete the room**, **Close the room**, OK | "This room is closed." on both phones |
| 11 | Phone A: tap **Delete the room and its data**, OK | Step 2, "Send the link", again |

Keep the game open on phone A while you play: the game runs there. After a short look at WhatsApp it goes on by itself.

## Tell Claude

**All 11 steps worked:** "The room test worked." Claude can then switch the rooms on for everybody, after your yes.

**Something was different:** stop there and tell Claude the number of the step, the phone (A or B) and the words on the screen. A screenshot is best. These help most:

| What you see | Tell Claude |
|---|---|
| Step 1: only two choices | "The third choice is missing" |
| Step 3: the Google window does not open, or closes at once | "Sign-in does not work", and which phone and browser |
| Step 4: "That is not allowed in this room." | "Not allowed after Get the link" (probably the rules are not published: SETUP.md, 4d) |
| Step 6: the game opens, but nobody invites you | "The link opens without the room" |
| Step 7: B is in, but A still shows 1 | "The host does not see the guest" |
| Step 9: one phone does not follow | "The board does not follow on phone A" (or B), and how long you waited |
