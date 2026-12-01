// 앱 그룹에서 마지막 접시를 읽고 자정에 날짜 표기를 바꾼다.
import SwiftUI
import WidgetKit

private struct Food: Decodable {
    let id: String
    let name: String
}

private struct Snapshot: Decodable {
    let date: String
    let pro: Bool
    let proExpiresAt: Double?
    let percent: Int
    let remaining: Int
    let foods: [Food]
}

private struct Entry: TimelineEntry {
    let date: Date
    let snapshot: Snapshot?
}

private struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> Entry { Entry(date: Date(), snapshot: nil) }

    private func read() -> Snapshot? {
        guard let text = UserDefaults(suiteName: "group.app.calorie.plate")?.string(forKey: "calorie.widget.v1") else { return nil }
        return try? JSONDecoder().decode(Snapshot.self, from: Data(text.utf8))
    }

    func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) {
        completion(Entry(date: Date(), snapshot: read()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
        let now = Date()
        let next = Calendar.current.date(byAdding: .day, value: 1, to: Calendar.current.startOfDay(for: now))!
        let snapshot = read()
        var dates = [now, next]
        if let ms = snapshot?.proExpiresAt {
            let expiration = Date(timeIntervalSince1970: ms / 1000)
            if expiration > now && expiration < next { dates.insert(expiration, at: 1) }
        }
        completion(Timeline(entries: dates.map { Entry(date: $0, snapshot: snapshot) }, policy: .atEnd))
    }
}

private struct PlateView: View {
    @Environment(\.widgetFamily) var family
    let entry: Entry
    private var locked: Bool {
        if family == .systemSmall { return false }
        guard let snapshot = entry.snapshot, snapshot.pro else { return true }
        return snapshot.proExpiresAt.map { $0 <= entry.date.timeIntervalSince1970 * 1000 } ?? false
    }
    private var title: String {
        guard let date = entry.snapshot?.date else { return "오늘의 접시" }
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = .current
        formatter.dateFormat = "yyyy-MM-dd"
        return formatter.string(from: entry.date) == date ? "오늘의 접시" : date + " 접시"
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 5) {
            Text(locked ? "접시 위젯 · Pro" : title).font(.caption)
            if locked {
                Label("Pro로 열기", systemImage: "lock.fill").font(.headline)
            } else if let snapshot = entry.snapshot {
                Text("잔량 \(snapshot.percent)%").font(.system(.title2, design: .rounded, weight: .bold))
                if let food = snapshot.foods.first {
                    HStack {
                        Image(food.id).resizable().scaledToFit()
                            .frame(width: family == .systemLarge ? 76 : 32, height: family == .systemLarge ? 76 : 32)
                        Text(food.name).font(.caption).lineLimit(1)
                    }
                } else {
                    Text("비어 있는 접시").font(.caption)
                }
                if family != .systemSmall { Text("\(snapshot.remaining) kcal 남음").font(.subheadline) }
            } else {
                Text("접시 열기").font(.headline)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .foregroundStyle(Color(red: 0.26, green: 0.17, blue: 0.11))
        .containerBackground(Color(red: 1, green: 0.97, blue: 0.91), for: .widget)
        .widgetURL(URL(string: locked ? "calorie://paywall" : "calorie://"))
    }
}

@main
struct PlateWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "PlateWidget", provider: Provider()) { entry in
            PlateView(entry: entry)
        }
        .configurationDisplayName("오늘의 접시")
        .description("접시에 남은 음식과 잔량을 확인하세요. 중형과 대형은 Pro에서 열 수 있어요.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}
