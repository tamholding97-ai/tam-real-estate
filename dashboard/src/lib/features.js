// Which parts this project has (the project generator sets them from project.yaml). Off: their menu
// items and pages are hidden. The APIs decide what is actually allowed; this only shapes the dashboard.
export const FEATURES = {
  // App users (the Mobile API): Members, Notifications, Help & Support, Legal pages, Maintenance mode
  appUsers: true,
  // One-way feedback from the app (Feedback)
  feedback: false,
  // Super Admin -> App versions
  appVersions: false,
  // Push notifications (Firebase): Notifications -> send to members
  pushNotifications: false,
  // Two-step verification for admins (an authenticator app)
  // Off for TAM: admins sign in with their password only (the API can still do it)
  adminTwoFactor: false,
  // The light / dark switch in the top bar
  darkMode: true,
};
