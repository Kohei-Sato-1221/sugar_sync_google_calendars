/**
 * 予定が同期の対象外であるかを判定します。
 * destKeyは同期先カレンダーのKey。同期先から同期された予定（_<destKey>_synced）を除外し、同期のループを防ぐ。
 */
 function isExcludedEvent(event, destKey) {
	const title = event.getTitle();
	const prefixes = ['info_', '非同期_', 'todo_'];
	const suffixes = ['_info', '_非同期', '_todo', '_' + destKey + '_synced'];
  
	if (event.isAllDayEvent()) {
	  Logger.log(`Skipped all-day event: ${title}`);
	  return true;
	}

	// 30分単位から1分ずらした予定（xx:01・xx:31開始、xx:29・xx:59終了）は同期しない
	if (event.getStartTime().getMinutes() % 30 === 1 || event.getEndTime().getMinutes() % 30 === 29) {
	  Logger.log(`Skipped event shifted by 1 minute: ${title}`);
	  return true;
	}

	for (const prefix of prefixes) {
	  if (title.startsWith(prefix)) {
		Logger.log(`Skipped event with prefix '${prefix}': ${title}`);
		return true;
	  }
	}
  
	for (const suffix of suffixes) {
		if (title.endsWith(suffix)) {
		Logger.log(`Skipped event with suffix '${suffix}': ${title}`);
		return true;
	  }
	}
  
	return false;
  }

  function getHashedDescriptionForPrivatePlan(originalTitle, eventStartTime, eventEndTime, sourceCalendarEmail) {
    const eventHash = Utilities.base64Encode(
      Utilities.newBlob(
        originalTitle + eventStartTime.getTime() + eventEndTime.getTime() + sourceCalendarEmail
          ).getBytes()
      );
    return `_hash:${eventHash}_`;
  }

/**
 * 同期元カレンダーの予定を取得します。取得できない場合はnullを返します。
 * FREE_BUSY_KEYSに含まれるカレンダー（空き時間情報のみ共有されているカレンダー）は、
 * 予定ありの時間帯を取得し、予定と同じように扱えるオブジェクトにして返します。
 */
function getSourceEvents(sourceCalendarEmail, destCalendar, startTime, endTime) {
  const sourceKey = getKeyByEmail(sourceCalendarEmail);
  if (typeof FREE_BUSY_KEYS !== 'undefined' && FREE_BUSY_KEYS.includes(sourceKey)) {
    return getBusyEvents(sourceCalendarEmail, sourceKey, destCalendar, startTime, endTime);
  }

  const sourceCalendar = CalendarApp.getCalendarById(sourceCalendarEmail);
  if (!sourceCalendar) {
    return null;
  }
  return sourceCalendar.getEvents(startTime, endTime);
}

/**
 * 空き時間情報のみ共有されているカレンダーから、予定ありの時間帯を取得します。
 * 重なっている予定は1つの時間帯にまとめられ、タイトルは空になります。
 * 高度なサービスのCalendar API（Calendar）を有効にしておく必要があります。
 */
function getBusyEvents(sourceCalendarEmail, sourceKey, destCalendar, startTime, endTime) {
  const response = Calendar.Freebusy.query({
    timeMin: startTime.toISOString(),
    timeMax: endTime.toISOString(),
    items: [{ id: sourceCalendarEmail }]
  });
  const result = response.calendars[sourceCalendarEmail];
  // 取得に失敗したまま進めると、同期済みの予定がすべて削除されてしまうため例外にする
  if (!result || (result.errors && result.errors.length > 0)) {
    throw new Error(`Failed to get free/busy of ${sourceCalendarEmail}: ${JSON.stringify(result && result.errors)}`);
  }

  // 同期先から同期元へ同期された予定の時間帯を差し引く（同期のループ防止）
  // 空き時間情報ではタイトルで見分けられないため、同期先の予定のうち同期元へ同期される予定の時間帯を使う
  const syncedRanges = destCalendar.getEvents(startTime, endTime)
    .filter(event => !isExcludedEvent(event, sourceKey) && event.getMyStatus() !== CalendarApp.GuestStatus.NO)
    .map(event => [event.getStartTime().getTime(), event.getEndTime().getTime()]);

  const events = [];
  (result.busy || []).forEach(busy => {
    const busyRange = [new Date(busy.start).getTime(), new Date(busy.end).getTime()];
    subtractRanges(busyRange, syncedRanges).forEach(([start, end]) => {
      events.push(createBusyEvent(new Date(start), new Date(end)));
    });
  });
  return events;
}

/**
 * 時間帯rangeから、rangesに含まれる時間帯を差し引いた残りの時間帯を返します。
 */
function subtractRanges(range, ranges) {
  let pieces = [range];
  ranges.forEach(([start, end]) => {
    pieces = pieces.flatMap(([pieceStart, pieceEnd]) => {
      if (end <= pieceStart || pieceEnd <= start) {
        return [[pieceStart, pieceEnd]];
      }
      const rest = [];
      if (pieceStart < start) {
        rest.push([pieceStart, start]);
      }
      if (end < pieceEnd) {
        rest.push([end, pieceEnd]);
      }
      return rest;
    });
  });
  return pieces;
}

/**
 * 予定ありの時間帯を、CalendarEventと同じメソッドで扱えるオブジェクトにします。
 * 0:00から0:00までの日単位の時間帯は、終日の予定として扱います。
 */
function createBusyEvent(startTime, endTime) {
  const ONE_DAY = 24 * 60 * 60 * 1000;
  return {
    getTitle: () => '',
    getDescription: () => '',
    getStartTime: () => startTime,
    getEndTime: () => endTime,
    getGuestList: () => [],
    getMyStatus: () => null,
    isAllDayEvent: () => startTime.getHours() === 0 && startTime.getMinutes() === 0 && (endTime - startTime) % ONE_DAY === 0
  };
}
