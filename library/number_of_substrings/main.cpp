#include <bits/stdc++.h>

#include <atcoder/all>
using namespace std;
using i32 = int;
using u32 = unsigned int;
using i64 = long long;
using u64 = unsigned long long;
#define FAST_IO                \
  ios::sync_with_stdio(false); \
  cin.tie(0);
const i64 INF = 1001001001001001001;
using Modint = atcoder::static_modint<998244353>;

int main() {
  FAST_IO

  string s;
  cin >> s;
  const i64 n = s.size();
  auto suffixes = atcoder::suffix_array(s);
  auto common = atcoder::lcp_array(s, suffixes);
  // 辞書順に接尾辞を追加する。直前の接尾辞との共通接頭辞だけは既に数えた。
  i64 distinct = n * (n + 1) / 2;
  for (int length : common) distinct -= length;
  cout << distinct << '\n';
}
