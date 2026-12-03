# Peak and Peak Squad recording plan

The Guide currently serves the earlier solo walkthrough. The interrupted replacement is a draft because its capture changed viewport height during the take and did not deliver 60 newly captured frames per second. Use the same layout, cursor, caption style, and pace for both new recordings.

## Solo Peak shot list

Use the detailed [solo storyboard](./STORYBOARD.md). Start with an empty guest workspace in an isolated browser profile.

1. Show the loading screen and landing page. Visit Features, the Guide, the workspace comparison, and one FAQ. Open Peak and show Today.
2. Create, edit, and reorder tasks with realistic names and time estimates. Show Auto weight, the three weight levels, capacity, the energy slider, Throttle, and moving a task to Backlog.
3. Open Notes and create a standalone project note. Add a formatted heading and checklist. Search for it, clear the search, and undo the clear. Capture a separate idea and convert it into a Backlog task.
4. Search and filter Backlog, then schedule a task from Energy Map using the date and time wheels. Show hourly energy patterns and the option to unschedule.
5. Check off a daily habit and show the Focus Music track picker and play controls. Keep any streamed song out of the recording soundtrack.
6. Start a focus session, pause and resume, add time, park a thought, minimize to Pipeline, then finish. Show the outcome, cooldown, and follow-up energy check.
7. Show weekly and all-time stats, manual focus logging, history filters, the monthly chart, and the 16-week Focus calendar.
8. Switch appearance. Show the sound and alert controls, volume, backup export and restore, and the confirmation for data deletion. Close the day with a reflection and show where work carries over.
9. Return to the landing page and point out the Guide and footer links. Verify separately that leaving the Guide pauses its video.

## Peak Squad shot list

Use [Supabase setup](../SUPABASE.md) and verify all three roles before recording. Use demonstration accounts with the display names Morgan Lee, Riley Chen, and Casey Patel. Keep email addresses, tokens, configuration, and invite codes outside the capture whenever possible.

1. Start with Morgan in the guest workspace. Open Squad from the navbar and show the sign-in entry. Sign in using the prepared demonstration browser profile.
2. Open Profile, add a short bio and photo or initials, and choose whether to share focus totals and active status. Return to Squad.
3. Create the **Research group** squad. Create and copy a one-use invite. Switch to Riley’s browser window within the same recording scene, then join with the invite.
4. Add **Review article notes** as Riley. Switch back to Morgan once the shared board updates, and move it to **In progress** so Riley can verify the change.
5. Choose a date on the shared calendar and add **Outline discussion**. Verify the scheduled task from the other account.
6. Open Riley’s profile from the roster. Show the display name, bio, role, and the approved optional fields. Start the group timer as Morgan, then show Riley’s timer advancing.
7. Switch to Casey and show that the invited squad is absent. Switch back to Riley, leave the squad, and show that access ends. Sign out and return to the solo workspace.

## Recording settings

- Use a dedicated 60 Hz or faster display and isolated browser profiles. Set OBS base and output to **1920 × 1080 at 60 fps**. Capture only the demonstration browser windows and their audio. Keep full-width content above a dedicated caption strip or supply a separate caption track.
- Record one continuous take. Use a black arrow cursor with a light outline, move it smoothly, give controls time to settle, and type at a natural pace. Use one gentle zoom if a small control needs it. Keep app sounds audible and leave the music bed low.
- In OBS, watch **View → Stats** for missed or skipped frames. Record a rehearsal, especially the profile-window switch, before the real take. Use H.264 with AAC at 48 kHz, start with hardware encoder quality around CQP 18–20 if available, and record to MKV before remuxing to MP4. [OBS quick start](https://obsproject.com/kb/quick-start-guide) · [OBS recording and remux guide](https://obsproject.com/kb/standard-recording-output-guide)
- Use short captions and keep them away from controls. Export a poster image taken from the correct recording. Review both takes from start to finish against the shot lists. Reject viewport jumps, stutter, unreadable text, visible secrets, or audio that drifts from its action.

These commands verify and prepare a captured file while preserving its captured timing:

```powershell
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,avg_frame_rate,nb_frames -of json peak-solo.mkv
ffmpeg -i peak-solo.mkv -map 0:v -map 0:a -c copy -movflags +faststart peak-solo.mp4
ffmpeg -ss 2 -i peak-solo.mp4 -frames:v 1 -vf 'scale=1280:-1' peak-solo-poster.jpg
```

Run the same commands for `peak-squad.mkv`. Frame-rate metadata alone does not prove smooth capture. Use the OBS Stats report and watch the finished video during typing, scrolling, and timer updates.
