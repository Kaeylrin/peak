// Anchor server time to the monotonic browser clock so device clock drift does not affect the timer.
export function createSquadClock(now = () => performance.now()) {
  let serverAtReceipt = null, receivedAt = 0
  return {
    sync(timestamp, sentAt, received) {
      const serverTime = Date.parse(timestamp)
      if (!Number.isFinite(serverTime) || !Number.isFinite(sentAt) || !Number.isFinite(received) || received < sentAt) return false
      serverAtReceipt = serverTime + (received - sentAt) / 2
      receivedAt = received
      return true
    },
    now() {
      return serverAtReceipt === null ? null : serverAtReceipt + (now() - receivedAt)
    },
  }
}
