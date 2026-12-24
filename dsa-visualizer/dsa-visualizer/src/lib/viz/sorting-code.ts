import { annotate, type AnnotatedCode } from './code';
import type { SortId } from './sorting';

export const SORT_CODE: Record<SortId, AnnotatedCode> = {
  bubble: annotate({
    javascript: `
function bubbleSort(a) {
  for (let end = a.length - 1; end > 0; end--) {
    let swapped = false;
    for (let j = 0; j < end; j++) {
      if (a[j] > a[j + 1]) { @@compare
        [a[j], a[j + 1]] = [a[j + 1], a[j]]; @@swap
        swapped = true;
      }
    }
    if (!swapped) break; @@early
  }
  return a;
}`,
    python: `
def bubble_sort(a):
    for end in range(len(a) - 1, 0, -1):
        swapped = False
        for j in range(end):
            if a[j] > a[j + 1]: @@compare
                a[j], a[j + 1] = a[j + 1], a[j] @@swap
                swapped = True
        if not swapped: @@early
            break
    return a`,
    cpp: `
void bubbleSort(vector<int>& a) {
  for (int end = (int)a.size() - 1; end > 0; end--) {
    bool swapped = false;
    for (int j = 0; j < end; j++) {
      if (a[j] > a[j + 1]) { @@compare
        swap(a[j], a[j + 1]); @@swap
        swapped = true;
      }
    }
    if (!swapped) break; @@early
  }
}`,
  }),
  selection: annotate({
    javascript: `
function selectionSort(a) {
  for (let i = 0; i < a.length - 1; i++) {
    let min = i; @@init
    for (let j = i + 1; j < a.length; j++) {
      if (a[j] < a[min]) { @@compare
        min = j; @@update
      }
    }
    if (min !== i) {
      [a[i], a[min]] = [a[min], a[i]]; @@swap
    }
  }
  return a;
}`,
    python: `
def selection_sort(a):
    for i in range(len(a) - 1):
        m = i @@init
        for j in range(i + 1, len(a)):
            if a[j] < a[m]: @@compare
                m = j @@update
        if m != i:
            a[i], a[m] = a[m], a[i] @@swap
    return a`,
    cpp: `
void selectionSort(vector<int>& a) {
  int n = a.size();
  for (int i = 0; i < n - 1; i++) {
    int m = i; @@init
    for (int j = i + 1; j < n; j++) {
      if (a[j] < a[m]) { @@compare
        m = j; @@update
      }
    }
    if (m != i) swap(a[i], a[m]); @@swap
  }
}`,
  }),
  insertion: annotate({
    javascript: `
function insertionSort(a) {
  for (let i = 1; i < a.length; i++) {
    let j = i; @@take
    while (j > 0 && a[j - 1] > a[j]) { @@compare
      [a[j - 1], a[j]] = [a[j], a[j - 1]]; @@swap
      j--;
    }
  }
  return a;
}`,
    python: `
def insertion_sort(a):
    for i in range(1, len(a)):
        j = i @@take
        while j > 0 and a[j - 1] > a[j]: @@compare
            a[j - 1], a[j] = a[j], a[j - 1] @@swap
            j -= 1
    return a`,
    cpp: `
void insertionSort(vector<int>& a) {
  for (int i = 1; i < (int)a.size(); i++) {
    int j = i; @@take
    while (j > 0 && a[j - 1] > a[j]) { @@compare
      swap(a[j - 1], a[j]); @@swap
      j--;
    }
  }
}`,
  }),
  shell: annotate({
    javascript: `
function shellSort(a) {
  let gap = Math.floor(a.length / 2);
  while (gap > 0) { @@gap
    for (let i = gap; i < a.length; i++) {
      let j = i; @@take
      while (j >= gap && a[j - gap] > a[j]) { @@compare
        [a[j - gap], a[j]] = [a[j], a[j - gap]]; @@swap
        j -= gap;
      }
    }
    gap = Math.floor(gap / 2);
  }
  return a;
}`,
    python: `
def shell_sort(a):
    gap = len(a) // 2
    while gap > 0: @@gap
        for i in range(gap, len(a)):
            j = i @@take
            while j >= gap and a[j - gap] > a[j]: @@compare
                a[j - gap], a[j] = a[j], a[j - gap] @@swap
                j -= gap
        gap //= 2
    return a`,
    cpp: `
void shellSort(vector<int>& a) {
  int n = a.size();
  for (int gap = n / 2; gap > 0; gap /= 2) { @@gap
    for (int i = gap; i < n; i++) {
      int j = i; @@take
      while (j >= gap && a[j - gap] > a[j]) { @@compare
        swap(a[j - gap], a[j]); @@swap
        j -= gap;
      }
    }
  }
}`,
  }),
  quick: annotate({
    javascript: `
function quickSort(a, lo = 0, hi = a.length - 1) {
  if (lo >= hi) return a; @@base
  const pivot = a[hi]; @@pivot
  let k = lo;
  for (let j = lo; j < hi; j++) {
    if (a[j] < pivot) { @@compare
      [a[k], a[j]] = [a[j], a[k]]; @@swap
      k++;
    }
  }
  [a[k], a[hi]] = [a[hi], a[k]]; @@place
  quickSort(a, lo, k - 1);
  quickSort(a, k + 1, hi);
  return a;
}`,
    python: `
def quick_sort(a, lo=0, hi=None):
    if hi is None:
        hi = len(a) - 1
    if lo >= hi: @@base
        return a
    pivot = a[hi] @@pivot
    k = lo
    for j in range(lo, hi):
        if a[j] < pivot: @@compare
            a[k], a[j] = a[j], a[k] @@swap
            k += 1
    a[k], a[hi] = a[hi], a[k] @@place
    quick_sort(a, lo, k - 1)
    quick_sort(a, k + 1, hi)
    return a`,
    cpp: `
void quickSort(vector<int>& a, int lo, int hi) {
  if (lo >= hi) return; @@base
  int pivot = a[hi], k = lo; @@pivot
  for (int j = lo; j < hi; j++) {
    if (a[j] < pivot) { @@compare
      swap(a[k], a[j]); @@swap
      k++;
    }
  }
  swap(a[k], a[hi]); @@place
  quickSort(a, lo, k - 1);
  quickSort(a, k + 1, hi);
}`,
  }),
  merge: annotate({
    javascript: `
function mergeSort(a, lo = 0, hi = a.length - 1) {
  if (lo >= hi) return a;
  const mid = Math.floor((lo + hi) / 2); @@divide
  mergeSort(a, lo, mid);
  mergeSort(a, mid + 1, hi);
  const left = a.slice(lo, mid + 1); @@split
  const right = a.slice(mid + 1, hi + 1);
  let i = 0, j = 0;
  for (let k = lo; k <= hi; k++) {
    if (j >= right.length || (i < left.length && left[i] <= right[j])) { @@compare
      a[k] = left[i++]; @@left
    } else {
      a[k] = right[j++]; @@right
    }
  }
  return a;
}`,
    python: `
def merge_sort(a, lo=0, hi=None):
    if hi is None:
        hi = len(a) - 1
    if lo >= hi:
        return a
    mid = (lo + hi) // 2 @@divide
    merge_sort(a, lo, mid)
    merge_sort(a, mid + 1, hi)
    left, right = a[lo:mid + 1], a[mid + 1:hi + 1] @@split
    i = j = 0
    for k in range(lo, hi + 1):
        if j >= len(right) or (i < len(left) and left[i] <= right[j]): @@compare
            a[k] = left[i] @@left
            i += 1
        else:
            a[k] = right[j] @@right
            j += 1
    return a`,
    cpp: `
void mergeSort(vector<int>& a, int lo, int hi) {
  if (lo >= hi) return;
  int mid = lo + (hi - lo) / 2; @@divide
  mergeSort(a, lo, mid);
  mergeSort(a, mid + 1, hi);
  vector<int> left(a.begin() + lo, a.begin() + mid + 1); @@split
  vector<int> right(a.begin() + mid + 1, a.begin() + hi + 1);
  size_t i = 0, j = 0;
  for (int k = lo; k <= hi; k++) {
    if (j >= right.size() || (i < left.size() && left[i] <= right[j])) @@compare
      a[k] = left[i++]; @@left
    else
      a[k] = right[j++]; @@right
  }
}`,
  }),
  heap: annotate({
    javascript: `
function siftDown(a, root, size) {
  while (2 * root + 1 < size) {
    let child = 2 * root + 1;
    if (child + 1 < size && a[child + 1] > a[child]) child++;
    if (a[child] <= a[root]) return; @@compare
    [a[root], a[child]] = [a[child], a[root]]; @@swap
    root = child;
  }
}

function heapSort(a) {
  for (let i = Math.floor(a.length / 2) - 1; i >= 0; i--) {
    siftDown(a, i, a.length); @@build
  }
  for (let end = a.length - 1; end > 0; end--) {
    [a[0], a[end]] = [a[end], a[0]]; @@extract
    siftDown(a, 0, end);
  }
  return a;
}`,
    python: `
def sift_down(a, root, size):
    while 2 * root + 1 < size:
        child = 2 * root + 1
        if child + 1 < size and a[child + 1] > a[child]:
            child += 1
        if a[child] <= a[root]: @@compare
            return
        a[root], a[child] = a[child], a[root] @@swap
        root = child

def heap_sort(a):
    for i in range(len(a) // 2 - 1, -1, -1):
        sift_down(a, i, len(a)) @@build
    for end in range(len(a) - 1, 0, -1):
        a[0], a[end] = a[end], a[0] @@extract
        sift_down(a, 0, end)
    return a`,
    cpp: `
void siftDown(vector<int>& a, int root, int size) {
  while (2 * root + 1 < size) {
    int child = 2 * root + 1;
    if (child + 1 < size && a[child + 1] > a[child]) child++;
    if (a[child] <= a[root]) return; @@compare
    swap(a[root], a[child]); @@swap
    root = child;
  }
}

void heapSort(vector<int>& a) {
  int n = a.size();
  for (int i = n / 2 - 1; i >= 0; i--) siftDown(a, i, n); @@build
  for (int end = n - 1; end > 0; end--) {
    swap(a[0], a[end]); @@extract
    siftDown(a, 0, end);
  }
}`,
  }),
  tim: annotate({
    javascript: `
function timSort(a, RUN = 8) {
  const n = a.length;
  for (let lo = 0; lo < n; lo += RUN) { @@run
    const hi = Math.min(lo + RUN, n);
    for (let i = lo + 1; i < hi; i++) {
      let j = i; @@take
      while (j > lo && a[j - 1] > a[j]) { @@compare
        [a[j - 1], a[j]] = [a[j], a[j - 1]]; @@swap
        j--;
      }
    }
  }
  for (let size = RUN; size < n; size *= 2) {
    for (let lo = 0; lo + size < n; lo += 2 * size) {
      merge(a, lo, lo + size, Math.min(lo + 2 * size, n)); @@split
    }
  }
  return a;
}

function merge(a, lo, mid, hi) {
  const left = a.slice(lo, mid), right = a.slice(mid, hi);
  let i = 0, j = 0;
  for (let k = lo; k < hi; k++) {
    if (j >= right.length || (i < left.length && left[i] <= right[j])) {
      a[k] = left[i++]; @@left
    } else {
      a[k] = right[j++]; @@right
    }
  }
}`,
    python: `
def tim_sort(a, RUN=8):
    n = len(a)
    for lo in range(0, n, RUN): @@run
        for i in range(lo + 1, min(lo + RUN, n)):
            j = i @@take
            while j > lo and a[j - 1] > a[j]: @@compare
                a[j - 1], a[j] = a[j], a[j - 1] @@swap
                j -= 1
    size = RUN
    while size < n:
        for lo in range(0, n - size, 2 * size):
            merge(a, lo, lo + size, min(lo + 2 * size, n)) @@split
        size *= 2
    return a

def merge(a, lo, mid, hi):
    left, right = a[lo:mid], a[mid:hi]
    i = j = 0
    for k in range(lo, hi):
        if j >= len(right) or (i < len(left) and left[i] <= right[j]):
            a[k] = left[i] @@left
            i += 1
        else:
            a[k] = right[j] @@right
            j += 1`,
  }),
  radix: annotate({
    javascript: `
function radixSort(a) {
  const max = Math.max(...a);
  for (let place = 1; Math.floor(max / place) > 0; place *= 10) { @@digit
    const buckets = Array.from({ length: 10 }, () => []);
    for (const x of a) {
      buckets[Math.floor(x / place) % 10].push(x); @@distribute
    }
    let k = 0;
    for (const bucket of buckets) {
      for (const x of bucket) a[k++] = x; @@collect
    }
  }
  return a;
}`,
    python: `
def radix_sort(a):
    place, biggest = 1, max(a, default=0)
    while biggest // place > 0: @@digit
        buckets = [[] for _ in range(10)]
        for x in a:
            buckets[x // place % 10].append(x) @@distribute
        a[:] = [x for bucket in buckets for x in bucket] @@collect
        place *= 10
    return a`,
    cpp: `
void radixSort(vector<int>& a) {
  if (a.empty()) return;
  int biggest = *max_element(a.begin(), a.end());
  for (long long place = 1; biggest / place > 0; place *= 10) { @@digit
    vector<vector<int>> buckets(10);
    for (int x : a) buckets[x / place % 10].push_back(x); @@distribute
    int k = 0;
    for (auto& bucket : buckets)
      for (int x : bucket) a[k++] = x; @@collect
  }
}`,
  }),
  bucket: annotate({
    javascript: `
function bucketSort(a) {
  const min = Math.min(...a), max = Math.max(...a);
  const count = Math.max(2, Math.floor(Math.sqrt(a.length)));
  const width = (max - min + 1) / count;
  const buckets = Array.from({ length: count }, () => []); @@digit
  for (const x of a) {
    buckets[Math.floor((x - min) / width)].push(x); @@distribute
  }
  let k = 0;
  for (const bucket of buckets) {
    bucket.sort((x, y) => x - y); @@inner
    for (const x of bucket) a[k++] = x; @@collect
  }
  return a;
}`,
    python: `
def bucket_sort(a):
    lo, hi = min(a), max(a)
    count = max(2, int(len(a) ** 0.5))
    width = (hi - lo + 1) / count
    buckets = [[] for _ in range(count)] @@digit
    for x in a:
        buckets[int((x - lo) / width)].append(x) @@distribute
    k = 0
    for bucket in buckets:
        bucket.sort() @@inner
        for x in bucket:
            a[k] = x @@collect
            k += 1
    return a`,
  }),
};
