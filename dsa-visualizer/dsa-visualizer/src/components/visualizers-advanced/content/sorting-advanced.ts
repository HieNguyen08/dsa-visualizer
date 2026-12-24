import { annotate } from '@/lib/viz/code';
import type { AdvancedSort } from '@/lib/viz/sorting-advanced';
import type { TheorySection } from '../theory';
import type { Principle } from './types';

export const principle: Principle = {
  title: 'Sắp xếp nâng cao',
  description: 'So sánh ba thuật toán chia để trị và heap với hai thuật toán không dựa trên so sánh.',
  timeComplexity: { best: 'O(n + k) với Counting Sort', average: 'O(n log n) với Merge, Quick, Heap', worst: 'O(n²) với Quick Sort' },
  spaceComplexity: 'O(1) đến O(n + k)',
  principles: ['Chia để trị: Merge Sort và Quick Sort', 'Cấu trúc heap: Heap Sort', 'Phân phối theo khóa: Counting Sort và Radix Sort', 'Mọi thuật toán dựa trên so sánh cần ít nhất cỡ n log n phép so sánh'],
  applications: ['Sắp xếp dữ liệu lớn', 'Sắp xếp ngoài bộ nhớ (Merge Sort)', 'Sắp xếp số nguyên, mã bưu chính (Radix Sort)', 'Thư viện chuẩn của các ngôn ngữ'],
  advantages: ['Nhanh hơn nhiều so với O(n²) trên dữ liệu lớn', 'Có lựa chọn cho từng ràng buộc: ổn định, bộ nhớ, trường hợp xấu'],
  disadvantages: ['Counting và Radix chỉ dùng được cho khóa rời rạc', 'Quick Sort có trường hợp xấu O(n²)'],
};

export const INFO: Record<AdvancedSort, { name: string; time: string; space: string; stable: boolean; summary: string; bestFor: string }> = {
  merge: { name: 'Merge Sort', time: 'O(n log n)', space: 'O(n)', stable: true, summary: 'Chia mảng làm hai nửa, sắp xếp từng nửa rồi trộn lại.', bestFor: 'Khi cần tính ổn định và bảo đảm trường hợp xấu nhất.' },
  quick: { name: 'Quick Sort', time: 'O(n log n), xấu O(n²)', space: 'O(log n)', stable: false, summary: 'Chọn một pivot, phân hoạch mảng quanh pivot rồi đệ quy hai phía.', bestFor: 'Sắp xếp đa dụng, nhanh trên thực tế.' },
  heap: { name: 'Heap Sort', time: 'O(n log n)', space: 'O(1)', stable: false, summary: 'Dựng max-heap rồi lần lượt đưa phần tử lớn nhất về cuối.', bestFor: 'Khi bộ nhớ hạn chế và cần hiệu năng ổn định.' },
  counting: { name: 'Counting Sort', time: 'O(n + k)', space: 'O(n + k)', stable: true, summary: 'Đếm số lần xuất hiện của từng giá trị rồi suy ra vị trí của chúng.', bestFor: 'Số nguyên trong khoảng nhỏ k.' },
  radix: { name: 'Radix Sort', time: 'O(d·(n + b))', space: 'O(n + b)', stable: true, summary: 'Sắp xếp ổn định theo từng chữ số, từ hàng đơn vị lên. d là số chữ số, b là cơ số.', bestFor: 'Số nguyên hoặc chuỗi có độ dài cố định.' },
};

export const theory: TheorySection[] = [
  { title: 'Merge Sort', text: 'Thuật toán chia để trị: chia mảng thành hai nửa, sắp xếp riêng rồi trộn lại.', items: [['Thời gian', 'O(n log n) trong mọi trường hợp'], ['Bộ nhớ', 'O(n) cho mảng phụ'], ['Ổn định', 'có, giữ thứ tự tương đối của phần tử bằng nhau'], ['Nên dùng', 'khi cần ổn định và bảo đảm trường hợp xấu nhất']] },
  { title: 'Quick Sort', text: 'Chọn một pivot và phân hoạch mảng quanh pivot. Mô phỏng dùng cách phân hoạch Lomuto với pivot là phần tử cuối.', items: [['Thời gian', 'trung bình O(n log n), xấu nhất O(n²), ví dụ mảng đã sắp xếp với pivot cuối'], ['Bộ nhớ', 'O(log n) trung bình cho ngăn xếp đệ quy'], ['Ổn định', 'không'], ['Nên dùng', 'sắp xếp đa dụng, hiệu năng trung bình tốt']] },
  { title: 'Heap Sort', text: 'Thuật toán dựa trên so sánh, dùng heap nhị phân để lấy phần tử lớn nhất.', items: [['Thời gian', 'O(n log n) trong mọi trường hợp'], ['Bộ nhớ', 'O(1), sắp xếp tại chỗ'], ['Ổn định', 'không'], ['Nên dùng', 'khi bộ nhớ hạn chế và cần hiệu năng ổn định']] },
  { title: 'Counting Sort', text: 'Không so sánh các phần tử với nhau mà đếm số lần xuất hiện của mỗi giá trị, nên vượt được cận dưới n log n.', items: [['Thời gian', 'O(n + k) với k là độ rộng khoảng giá trị'], ['Bộ nhớ', 'O(n + k)'], ['Ổn định', 'có, nhờ duyệt từ phải sang trái khi đặt kết quả'], ['Nên dùng', 'số nguyên trong khoảng nhỏ']] },
  { title: 'Radix Sort', text: 'Áp dụng một phép sắp xếp ổn định cho từng chữ số, từ thấp tới cao. Tính ổn định bảo đảm kết quả của lượt trước không bị phá.', items: [['Thời gian', 'O(d·(n + b)) với d chữ số ở cơ số b'], ['Bộ nhớ', 'O(n + b)'], ['Ổn định', 'có'], ['Nên dùng', 'nhiều số nguyên có số chữ số nhỏ']] },
];

export const codes: Record<AdvancedSort, ReturnType<typeof annotate>> = {
  merge: annotate({
    javascript: `
function mergeSort(a, left = 0, right = a.length - 1) {
  if (left >= right) return a;                    @@done
  const mid = (left + right) >> 1;                @@split
  mergeSort(a, left, mid);
  mergeSort(a, mid + 1, right);
  const L = a.slice(left, mid + 1);               @@merge
  const R = a.slice(mid + 1, right + 1);
  let i = 0, j = 0;
  for (let k = left; k <= right; k++) {
    const takeLeft = j >= R.length || (i < L.length && L[i] <= R[j]);
    a[k] = takeLeft ? L[i++] : R[j++];            @@take
  }
  return a;
}`,
    python: `
def merge_sort(a, left, right):
    if left >= right:
        return                                    @@done
    mid = (left + right) // 2                     @@split
    merge_sort(a, left, mid)
    merge_sort(a, mid + 1, right)
    L, R = a[left:mid + 1], a[mid + 1:right + 1]  @@merge
    i = j = 0
    for k in range(left, right + 1):
        if j >= len(R) or (i < len(L) and L[i] <= R[j]):
            a[k] = L[i]                           @@take
            i += 1
        else:
            a[k] = R[j]
            j += 1`,
  }),
  quick: annotate({
    javascript: `
function quickSort(a, low = 0, high = a.length - 1) {
  if (low >= high) return a;                      @@base
  const pivot = a[high];                          @@pivot
  let i = low;
  for (let j = low; j < high; j++) {
    if (a[j] < pivot) {                           @@compare
      [a[i], a[j]] = [a[j], a[i]];                @@swap
      i++;
    }
  }
  [a[i], a[high]] = [a[high], a[i]];              @@place
  quickSort(a, low, i - 1);
  quickSort(a, i + 1, high);
  return a;                                       @@done
}`,
    python: `
def quick_sort(a, low, high):
    if low >= high:
        return a                                  @@base
    pivot = a[high]                               @@pivot
    i = low
    for j in range(low, high):
        if a[j] < pivot:                          @@compare
            a[i], a[j] = a[j], a[i]               @@swap
            i += 1
    a[i], a[high] = a[high], a[i]                 @@place
    quick_sort(a, low, i - 1)
    quick_sort(a, i + 1, high)
    return a                                      @@done`,
  }),
  heap: annotate({
    javascript: `
function heapify(a, size, i) {
  while (true) {
    let largest = i;
    for (const c of [2 * i + 1, 2 * i + 2])
      if (c < size && a[c] > a[largest]) largest = c;   @@heapify
    if (largest === i) return;
    [a[i], a[largest]] = [a[largest], a[i]];      @@swap
    i = largest;
  }
}
function heapSort(a) {
  for (let i = (a.length >> 1) - 1; i >= 0; i--)
    heapify(a, a.length, i);                      @@build
  for (let end = a.length - 1; end > 0; end--) {
    [a[0], a[end]] = [a[end], a[0]];              @@extract
    heapify(a, end, 0);
  }
  return a;                                       @@done
}`,
    python: `
def heapify(a, size, i):
    while True:
        largest = i
        for c in (2 * i + 1, 2 * i + 2):
            if c < size and a[c] > a[largest]:    @@heapify
                largest = c
        if largest == i:
            return
        a[i], a[largest] = a[largest], a[i]       @@swap
        i = largest

def heap_sort(a):
    for i in range(len(a) // 2 - 1, -1, -1):
        heapify(a, len(a), i)                     @@build
    for end in range(len(a) - 1, 0, -1):
        a[0], a[end] = a[end], a[0]               @@extract
        heapify(a, end, 0)
    return a                                      @@done`,
  }),
  counting: annotate({
    javascript: `
function countingSort(a) {
  const count = new Array(Math.max(...a) + 1).fill(0);   @@start
  for (const v of a) count[v]++;                  @@count
  for (let k = 1; k < count.length; k++)
    count[k] += count[k - 1];                     @@prefix
  const out = new Array(a.length);
  for (let i = a.length - 1; i >= 0; i--) {
    out[--count[a[i]]] = a[i];                    @@place
  }
  return out;                                     @@done
}`,
    python: `
def counting_sort(a):
    count = [0] * (max(a) + 1)                    @@start
    for v in a:
        count[v] += 1                             @@count
    for k in range(1, len(count)):
        count[k] += count[k - 1]                  @@prefix
    out = [0] * len(a)
    for v in reversed(a):
        count[v] -= 1
        out[count[v]] = v                         @@place
    return out                                    @@done`,
  }),
  radix: annotate({
    javascript: `
function radixSort(a) {
  const max = Math.max(...a);                     @@start
  for (let base = 1; Math.floor(max / base) > 0; base *= 10) {
    const digit = (v) => Math.floor(v / base) % 10;
    const count = new Array(10).fill(0);
    for (const v of a) count[digit(v)]++;         @@count
    for (let k = 1; k < 10; k++) count[k] += count[k - 1];   @@prefix
    const out = new Array(a.length);
    for (let i = a.length - 1; i >= 0; i--)
      out[--count[digit(a[i])]] = a[i];           @@place
    a = out;                                      @@pass
  }
  return a;                                       @@done
}`,
    python: `
def radix_sort(a):
    biggest, base = max(a), 1                     @@start
    while biggest // base > 0:
        count = [0] * 10
        for v in a:
            count[v // base % 10] += 1            @@count
        for k in range(1, 10):
            count[k] += count[k - 1]              @@prefix
        out = [0] * len(a)
        for v in reversed(a):
            d = v // base % 10
            count[d] -= 1
            out[count[d]] = v                     @@place
        a, base = out, base * 10                  @@pass
    return a                                      @@done`,
  }),
};
