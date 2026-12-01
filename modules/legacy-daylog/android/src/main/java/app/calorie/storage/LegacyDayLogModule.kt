// AsyncStorage 2.x의 단일 행이 CursorWindow보다 큰 경우 작은 SQL 결과로 나눠 읽는다.
package app.calorie.storage

import android.database.sqlite.SQLiteDatabase
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class LegacyDayLogModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("LegacyDayLog")

    AsyncFunction("read") { key: String ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      val file = context.getDatabasePath("RKStorage")
      SQLiteDatabase.openDatabase(file.path, null, SQLiteDatabase.OPEN_READONLY).use { db ->
        val chunkSize = 65536
        val result = StringBuilder()
        var offset = 1
        while (true) {
          val piece = db.rawQuery(
            "SELECT substr(value, ?, ?) FROM catalystLocalStorage WHERE key = ?",
            arrayOf(offset.toString(), chunkSize.toString(), key)
          ).use { cursor ->
            check(cursor.moveToFirst()) { "Missing day log" }
            cursor.getString(0)
          }
          if (piece.isEmpty()) break
          result.append(piece)
          // SQLite substr counts Unicode code points, including supplementary characters as one.
          offset += chunkSize
        }
        result.toString()
      }
    }
  }
}
