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

struct Line {
  i64 slope = 0, intercept = numeric_limits<i64>::max();
  i64 at(i64 x) const { return slope * x + intercept; }
};

class LiChaoTree {
  vector<i64> xs;
  vector<Line> tree;

  void insert(Line line, int node, int l, int r) {
    int mid = (l + r) / 2;
    // 中央で小さい方を残す。もう一方が勝てるのは左右の高々一方。
    if (line.at(xs[mid]) < tree[node].at(xs[mid]))
      swap(line, tree[node]);
    if (r - l == 1)
      return;
    if (line.at(xs[l]) < tree[node].at(xs[l]))
      insert(line, 2 * node, l, mid);
    else if (line.at(xs[r - 1]) < tree[node].at(xs[r - 1]))
      insert(line, 2 * node + 1, mid, r);
  }

 public:
  explicit LiChaoTree(vector<i64> coordinates) : xs(move(coordinates)), tree(4 * xs.size()) {}
  void add(Line line) { insert(line, 1, 0, xs.size()); }
  i64 minimum(i64 x) const {
    i64 best = numeric_limits<i64>::max();
    int l = 0, r = xs.size(), node = 1;
    while (true) {
      best = min(best, tree[node].at(x));
      if (r - l == 1)
        return best;
      int mid = (l + r) / 2;
      if (x < xs[mid]) {
        node = 2 * node;
        r = mid;
      } else {
        node = 2 * node + 1;
        l = mid;
      }
    }
  }
};

struct Query {
  int type;
  i64 a, b;
};

int main() {
  FAST_IO

  int n, q;
  scanf("%d%d", &n, &q);
  vector<Line> initial(n);
  for (auto& line : initial) scanf("%lld%lld", &line.slope, &line.intercept);
  // 実際に最小値を尋ねる座標だけを木の葉にする。
  vector<Query> queries(q);
  vector<i64> xs;
  for (auto& query : queries) {
    scanf("%d%lld", &query.type, &query.a);
    if (query.type == 0)
      scanf("%lld", &query.b);
    else
      xs.push_back(query.a);
  }
  if (xs.empty())
    return 0;
  sort(xs.begin(), xs.end());
  xs.erase(unique(xs.begin(), xs.end()), xs.end());
  LiChaoTree tree(move(xs));
  for (Line line : initial) tree.add(line);
  for (auto query : queries) {
    if (query.type == 0)
      tree.add({query.a, query.b});
    else
      printf("%lld\n", tree.minimum(query.a));
  }
}
