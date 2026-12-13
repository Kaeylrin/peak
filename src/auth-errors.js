export function accountErrorMessage(error) {
  if (error?.code === 'over_email_send_rate_limit' || /email rate limit exceeded/i.test(error?.message ?? '')) {
    return 'Too many confirmation emails were requested. Please wait before trying again, and check your inbox and spam folder for an earlier email.'
  }
  return error?.message || 'Unable to complete that action.'
}
