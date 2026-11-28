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

  int n;
  scanf("%d", &n);
  vector<int> tails, last, previous(n, -1);
  for (int i = 0; i < n; ++i) {
    int x;
    scanf("%d", &x);
    // tails[k] は長さ k+1 の増加部分列の末尾に置ける最小値。
    int k = lower_bound(tails.begin(), tails.end(), x) - tails.begin();
    if (k > 0)
      previous[i] = last[k - 1];
    if (k == static_cast<int>(tails.size())) {
      tails.push_back(x);
      last.push_back(i);
    } else {
      tails[k] = x;
      last[k] = i;
    }
  }
  vector<int> indices;
  for (int i = last.back(); i != -1; i = previous[i]) indices.push_back(i);
  reverse(indices.begin(), indices.end());
  printf("%zu\n", indices.size());
  for (int i : indices) printf("%d ", i);
  puts("");
}
