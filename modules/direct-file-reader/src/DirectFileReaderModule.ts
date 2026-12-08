import { NativeModule, requireNativeModule } from "expo";
import type { DirectFileReaderModuleType } from "./DirectFileReader.types";

declare class DirectFileReaderModule extends NativeModule<DirectFileReaderModuleType> {}

export default requireNativeModule<DirectFileReaderModuleType>(
  "DirectFileReader",
);
