import { PermissionsAndroid, Platform } from "react-native";

const ANDROID_NOTIFICATION_PERMISSION_API = 33;

/**
 * Android 13 (API 33) introduced the runtime notification permission.
 * Older Android versions do not require a runtime request.
 */
function requiresRuntimeNotificationPermission(): boolean {
  return (
    Platform.OS === "android" &&
    Number(Platform.Version) >= ANDROID_NOTIFICATION_PERMISSION_API
  );
}

/**
 * Checks whether MediTrack may post notifications on this device.
 * On platforms without Android's runtime permission model this returns true.
 */
export async function hasBackgroundImportNotificationPermission(): Promise<boolean> {
  if (!requiresRuntimeNotificationPermission()) {
    return true;
  }

  return PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
  );
}

/**
 * Requests notification permission before starting an import.
 * Returns false when the user denies the request.
 */
export async function requestBackgroundImportNotificationPermission(): Promise<boolean> {
  if (!requiresRuntimeNotificationPermission()) {
    return true;
  }

  const permission = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;
  const alreadyGranted = await PermissionsAndroid.check(permission);

  if (alreadyGranted) {
    return true;
  }

  const result = await PermissionsAndroid.request(permission, {
    title: "MediTrack-Benachrichtigungen",
    message:
      "MediTrack benötigt die Benachrichtigungsberechtigung, um den Fortschritt und den Abschluss des Franchise-Imports anzuzeigen.",
    buttonPositive: "Erlauben",
    buttonNegative: "Nicht jetzt",
  });

  return result === PermissionsAndroid.RESULTS.GRANTED;
}
