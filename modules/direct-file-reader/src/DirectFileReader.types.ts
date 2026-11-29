// Define your exported module types here.

export type DirectFileReaderModuleEvents = {};

export type DirectFileReaderModuleType = {
  readFile(uri: string): Promise<string>;
};
