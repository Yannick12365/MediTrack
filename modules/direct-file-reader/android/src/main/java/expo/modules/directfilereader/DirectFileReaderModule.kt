
package expo.modules.directfilereader

import android.net.Uri
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.BufferedReader
import java.io.InputStreamReader

class DirectFileReaderModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("DirectFileReader")

    AsyncFunction("readFile") { uriString: String ->
      val context = appContext.reactContext
        ?: throw Exception("Android-Kontext nicht verfügbar")

      val uri = Uri.parse(uriString)

      if (uri.scheme != "content") {
        throw Exception("Es wird eine Android content://-URI erwartet")
      }

      val inputStream = context.contentResolver.openInputStream(uri)
        ?: throw Exception("Datei konnte nicht geöffnet werden")

      inputStream.bufferedReader(Charsets.UTF_8).use { reader ->
        reader.readText()
      }
    }
  }
}
