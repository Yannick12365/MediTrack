import { NativeModule, requireNativeModule } from "expo";

export interface MediTrackBackgroundModuleType {
  [eventName: string]: (...args: any[]) => void;

  startService(title: string, message: string): Promise<void>;
  updateProgress(current: number, total: number): Promise<void>;
  completeService(
    completed: number,
    failed: number,
    total: number,
  ): Promise<void>;
  stopService(): Promise<void>;
}

declare class MediTrackBackgroundModule extends NativeModule<MediTrackBackgroundModuleType> {}

export default requireNativeModule<MediTrackBackgroundModuleType>(
  "MediTrackBackground",
);
