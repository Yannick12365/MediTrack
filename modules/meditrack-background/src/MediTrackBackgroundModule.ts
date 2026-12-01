import { NativeModule, requireNativeModule } from "expo";

export interface BackgroundImportOptions {
  title: string;
  message: string;
}

export interface BackgroundImportProgress {
  current: number;
  total: number;
}

export interface MediTrackBackgroundModuleType {
  [eventName: string]: (...args: any[]) => void;

  startService(options: BackgroundImportOptions): Promise<void>;
  updateProgress(progress: BackgroundImportProgress): Promise<void>;
  stopService(): Promise<void>;
}

declare class MediTrackBackgroundModule extends NativeModule<MediTrackBackgroundModuleType> {}

export default requireNativeModule<MediTrackBackgroundModuleType>(
  "MediTrackBackground",
);
