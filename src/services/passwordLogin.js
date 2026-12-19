export async function passwordLogin(client, email, password) {
  if (!client) return 'Email sign-in is not configured.';
  const address = email.trim();
  if (!address || !password) return 'Enter your email and store password.';
  try {
    const { error } = await client.auth.signInWithPassword({ email: address, password });
    if (!error) return '';
    if (error.code === 'invalid_credentials' || error.message === 'Invalid login credentials') {
      return 'Email or password not recognized. Use your MEOW STORE password. New users need to create an account first.';
    }
    if (error.code === 'email_not_confirmed') return 'Confirm your email using the link in your inbox before signing in.';
    if (error.status === 429) return 'Too many attempts. Wait a few minutes before trying again.';
    return error.message || 'Sign-in failed. Please try again.';
  } catch {
    return 'Could not reach the sign-in service. Check your connection and try again.';
  }
}
