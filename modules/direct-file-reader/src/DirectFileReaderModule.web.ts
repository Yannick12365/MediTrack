import { NativeModule, registerWebModule } from "expo";
import type { DirectFileReaderModuleType } from "./DirectFileReader.types";

class DirectFileReaderModule extends NativeModule<DirectFileReaderModuleType> {
  async readFile(_uri: string): Promise<string> {
    throw new Error("Der direkte Dateiimport ist nur auf Android verfügbar.");
  }
}

export default registerWebModule(
  DirectFileReaderModule,
  "DirectFileReaderModule",
);
