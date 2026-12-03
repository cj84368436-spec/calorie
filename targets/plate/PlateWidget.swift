// 앱 그룹에서 마지막 접시를 읽고 자정에 날짜 표기를 바꾼다.
import SwiftUI
import UIKit
import WidgetKit

private struct Food: Decodable {
    let id: String
    let name: String
}

private struct Snapshot: Decodable {
    let date: String
    let pro: Bool
    let proExpiresAt: Double?
    let burnedPercent: Int
    let remaining: Int
    let foods: [Food]
}

private struct LegacySnapshot: Decodable {
    let date: String
    let pro: Bool
    let proExpiresAt: Double?
    let percent: Int
    let remaining: Int
    let foods: [Food]

    var snapshot: Snapshot? {
        guard (0...100).contains(percent), remaining >= 0 else { return nil }
        let progress = foods.isEmpty ? 0 : min(remaining > 0 ? 99 : 100, 100 - percent)
        return Snapshot(date: date, pro: pro, proExpiresAt: proExpiresAt,
                        burnedPercent: progress, remaining: remaining, foods: foods)
    }
}

private struct Entry: TimelineEntry {
    let date: Date
    let snapshot: Snapshot?
}

private extension WidgetFamily {
    var isAccessory: Bool {
        self == .accessoryCircular || self == .accessoryRectangular || self == .accessoryInline
    }
}

private struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> Entry { Entry(date: Date(), snapshot: nil) }

    private func read() -> Snapshot? {
        guard let storage = UserDefaults(suiteName: "group.app.calorie.plate") else { return nil }
        let decoder = JSONDecoder()
        if let text = storage.string(forKey: "calorie.widget.v2"),
           let snapshot = try? decoder.decode(Snapshot.self, from: Data(text.utf8)),
           (0...100).contains(snapshot.burnedPercent), snapshot.remaining >= 0 {
            return snapshot
        }
        guard let text = storage.string(forKey: "calorie.widget.v1") else { return nil }
        return (try? decoder.decode(LegacySnapshot.self, from: Data(text.utf8)))?.snapshot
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

private struct FoodImage: View {
    let id: String
    var size: CGFloat

    var body: some View {
        let asset = id.hasPrefix("starter_") ? String(id.dropFirst("starter_".count)) : id
        if UIImage(named: asset) != nil {
            Image(asset).resizable().scaledToFit().frame(width: size, height: size)
        } else {
            Image(systemName: "questionmark.circle").frame(width: size, height: size)
        }
    }
}

private struct PlateView: View {
    @Environment(\.widgetFamily) var family
    let entry: Entry

    private var todayKey: String {
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = .current
        formatter.dateFormat = "yyyy-MM-dd"
        return formatter.string(from: entry.date)
    }

    private var isToday: Bool {
        guard let snapshot = entry.snapshot else { return false }
        return snapshot.date == todayKey
    }

    // 소형 홈 위젯과 잠금화면 위젯은 무료, 중형·대형 홈 위젯만 Pro다.
    private var locked: Bool {
        if family == .systemSmall || family.isAccessory { return false }
        guard let snapshot = entry.snapshot, snapshot.pro else { return true }
        guard let expires = snapshot.proExpiresAt else { return false }
        return expires <= entry.date.timeIntervalSince1970 * 1000
    }

    private var title: String {
        guard let date = entry.snapshot?.date else { return "오늘의 접시" }
        return isToday ? "오늘의 접시" : koreanDate(date) + " 접시"
    }

    private func koreanDate(_ key: String) -> String {
        let parts = key.split(separator: "-")
        guard parts.count == 3, let month = Int(parts[1]), let day = Int(parts[2]) else { return key }
        return "\(month)월 \(day)일"
    }

    private func isDone(_ snapshot: Snapshot) -> Bool {
        !snapshot.foods.isEmpty && snapshot.burnedPercent == 100
    }

    private func headline(_ snapshot: Snapshot) -> String {
        if !isToday { return "지난 접시" }
        if snapshot.foods.isEmpty { return "비어 있는 접시" }
        return "태우기 \(snapshot.burnedPercent)%"
    }

    private func detail(_ snapshot: Snapshot) -> String {
        if !isToday { return "앱에서 오늘 접시를 확인하세요" }
        if snapshot.foods.isEmpty { return "음식을 담아 보세요" }
        if isDone(snapshot) { return "태우기 영수증을 확인하세요" }
        let food = snapshot.foods.first?.name ?? "음식"
        return "\(food) · \(snapshot.remaining) kcal 남았어요"
    }

    var body: some View {
        Group {
            switch family {
            case .accessoryInline:
                inlineView
            case .accessoryCircular:
                circularView
            case .accessoryRectangular:
                rectangularView
            default:
                homeView
            }
        }
        .widgetURL(URL(string: locked ? "calorie://paywall" : "calorie://"))
    }

    // MARK: - 홈 위젯

    @ViewBuilder
    private var homeView: some View {
        VStack(alignment: .leading, spacing: 5) {
            Text(locked ? "접시 위젯 · Pro" : title).font(.caption)
            if locked {
                Label("Pro로 열기", systemImage: "lock.fill").font(.headline)
            } else if let snapshot = entry.snapshot {
                Text(headline(snapshot)).font(.system(.title2, design: .rounded, weight: .bold))
                if let food = snapshot.foods.first, !isDone(snapshot) {
                    HStack {
                        FoodImage(id: food.id, size: family == .systemLarge ? 76 : 32)
                        Text(food.name).font(.caption).lineLimit(1)
                    }
                }
                if !isToday || snapshot.foods.isEmpty || isDone(snapshot) {
                    Text(detail(snapshot)).font(.caption)
                } else if family != .systemSmall {
                    Text("태울 칼로리 \(snapshot.remaining) kcal").font(.subheadline)
                }
            } else {
                Text("접시 열기").font(.headline)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .foregroundStyle(Color(red: 0.26, green: 0.17, blue: 0.11))
        .containerBackground(Color(red: 1, green: 0.97, blue: 0.91), for: .widget)
    }

    // MARK: - 잠금화면 위젯

    @ViewBuilder
    private var inlineView: some View {
        if let snapshot = entry.snapshot {
            Text(headline(snapshot)).privacySensitive()
        } else {
            Text("접시 열기")
        }
    }

    @ViewBuilder
    private var circularView: some View {
        if let snapshot = entry.snapshot, isToday {
            if isDone(snapshot) {
                Gauge(value: 1) {
                    Text("태우기 완료")
                } currentValueLabel: {
                    Text("100%")
                }
                .gaugeStyle(.accessoryCircularCapacity)
                .privacySensitive()
            } else if snapshot.foods.isEmpty {
                Gauge(value: 0) {
                    Text("빈 접시")
                } currentValueLabel: {
                    Image(systemName: "fork.knife")
                }
                .gaugeStyle(.accessoryCircularCapacity)
            } else {
                Gauge(value: Double(snapshot.burnedPercent) / 100) {
                    Text("태우기 진행률")
                } currentValueLabel: {
                    Text("\(snapshot.burnedPercent)%")
                }
                .gaugeStyle(.accessoryCircularCapacity)
                .privacySensitive()
            }
        } else {
            Gauge(value: 0) {
                Text("접시")
            } currentValueLabel: {
                Image(systemName: "flame")
            }
            .gaugeStyle(.accessoryCircularCapacity)
            .accessibilityLabel(entry.snapshot == nil ? "접시 열기" : "지난 접시 · 앱에서 확인하세요")
        }
    }

    @ViewBuilder
    private var rectangularView: some View {
        if let snapshot = entry.snapshot {
            VStack(alignment: .leading, spacing: 1) {
                Text(title).font(.caption2)
                Text(headline(snapshot)).font(.headline).privacySensitive()
                Text(detail(snapshot)).font(.caption2).lineLimit(1).privacySensitive()
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
            .accessibilityElement(children: .combine)
        } else {
            VStack(alignment: .leading, spacing: 1) {
                Text("오늘의 접시").font(.caption2)
                Text("접시 열기").font(.headline)
                Text("앱에서 태우기를 시작하세요").font(.caption2).lineLimit(1)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        }
    }
}

@main
struct PlateWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "PlateWidget", provider: Provider()) { entry in
            PlateView(entry: entry)
        }
        .configurationDisplayName("오늘의 접시")
        .description("접시에 남은 음식과 태우기 진행률을 확인하세요. 잠금화면 위젯과 소형 홈 위젯은 무료이고, 중형과 대형 홈 위젯은 Pro에서 열 수 있어요.")
        .supportedFamilies([
            .systemSmall, .systemMedium, .systemLarge,
            .accessoryCircular, .accessoryRectangular, .accessoryInline,
        ])
    }
}
