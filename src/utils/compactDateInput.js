/**
 * 将手工输入的日期字符串规范为 yyyy-MM-dd。
 * 支持：20210101、2021-2-16、2021/01/01、2021.01.01、2021年01月01日、202111（→2021-11-01）等。
 * force=true 时无法识别则返回空串（清空）。
 */
export function isValidYmd(ymd) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymd || '').trim());
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, mo - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d;
}

function formatYmd(y, mo, d) {
  const formatted = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  return isValidYmd(formatted) ? formatted : '';
}

export function normalizeCompactDateInput(value, force = false) {
  if (value == null || value === '') return '';
  const s = String(value).trim();
  if (!s) return '';

  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return isValidYmd(s) ? s : (force ? '' : s);
  }

  // 2021年01月01日 / 2021年1月1日
  const cnMatch = s.match(/^(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日?$/);
  if (cnMatch) {
    const formatted = formatYmd(cnMatch[1], cnMatch[2], cnMatch[3]);
    return formatted || (force ? '' : s);
  }

  // 2021/01/01、2021-1-1、2021.01.01
  const sepMatch = s.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})$/);
  if (sepMatch) {
    const formatted = formatYmd(sepMatch[1], sepMatch[2], sepMatch[3]);
    return formatted || (force ? '' : s);
  }

  // 纯数字 8 位：20210101
  if (/^\d{8}$/.test(s)) {
    const formatted = formatYmd(s.slice(0, 4), s.slice(4, 6), s.slice(6, 8));
    return formatted || (force ? '' : s);
  }

  // 纯数字 6 位：202111 → 2021-11-01（年月，日默认 01）
  if (/^\d{6}$/.test(s)) {
    const formatted = formatYmd(s.slice(0, 4), s.slice(4, 6), 1);
    return formatted || (force ? '' : s);
  }

  // 去掉非数字后恰为 8 位（兜底）
  const digits = s.replace(/\D/g, '');
  if (/^\d{8}$/.test(digits)) {
    const formatted = formatYmd(digits.slice(0, 4), digits.slice(4, 6), digits.slice(6, 8));
    return formatted || (force ? '' : s);
  }

  return force ? '' : s;
}

/** 从 el-date-picker / el-input blur 事件参数中读取输入框原始值 */
export function readDatePickerInputValue(pickerOrEvent, fallback = '') {
  if (pickerOrEvent && pickerOrEvent.target && pickerOrEvent.target.tagName === 'INPUT') {
    return pickerOrEvent.target.value;
  }
  if (pickerOrEvent && pickerOrEvent.$el) {
    const input = pickerOrEvent.$el.querySelector('input');
    if (input) return input.value;
  }
  return fallback;
}
