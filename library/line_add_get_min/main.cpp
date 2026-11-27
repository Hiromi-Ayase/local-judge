#include <algorithm>
#include <cstdio>
#include <limits>
#include <vector>

using Integer = long long;
struct Line {
    Integer slope = 0, intercept = std::numeric_limits<Integer>::max();
    Integer at(Integer x) const { return slope * x + intercept; }
};

class LiChaoTree {
    std::vector<Integer> xs;
    std::vector<Line> tree;

    void insert(Line line, int node, int l, int r) {
        int mid = (l + r) / 2;
        // 中央で小さい方を残す。もう一方が勝てるのは左右の高々一方。
        if (line.at(xs[mid]) < tree[node].at(xs[mid])) std::swap(line, tree[node]);
        if (r - l == 1) return;
        if (line.at(xs[l]) < tree[node].at(xs[l]))
            insert(line, 2 * node, l, mid);
        else if (line.at(xs[r - 1]) < tree[node].at(xs[r - 1]))
            insert(line, 2 * node + 1, mid, r);
    }

public:
    explicit LiChaoTree(std::vector<Integer> coordinates) : xs(std::move(coordinates)), tree(4 * xs.size()) {}
    void add(Line line) { insert(line, 1, 0, xs.size()); }
    Integer minimum(Integer x) const {
        Integer best = std::numeric_limits<Integer>::max();
        int l = 0, r = xs.size(), node = 1;
        while (true) {
            best = std::min(best, tree[node].at(x));
            if (r - l == 1) return best;
            int mid = (l + r) / 2;
            if (x < xs[mid]) { node = 2 * node; r = mid; }
            else { node = 2 * node + 1; l = mid; }
        }
    }
};

struct Query { int type; Integer a, b; };

int main() {
    int n, q;
    std::scanf("%d%d", &n, &q);
    std::vector<Line> initial(n);
    for (auto& line : initial) std::scanf("%lld%lld", &line.slope, &line.intercept);
    // 実際に最小値を尋ねる座標だけを木の葉にする。
    std::vector<Query> queries(q);
    std::vector<Integer> xs;
    for (auto& query : queries) {
        std::scanf("%d%lld", &query.type, &query.a);
        if (query.type == 0) std::scanf("%lld", &query.b);
        else xs.push_back(query.a);
    }
    if (xs.empty()) return 0;
    std::sort(xs.begin(), xs.end());
    xs.erase(std::unique(xs.begin(), xs.end()), xs.end());
    LiChaoTree tree(std::move(xs));
    for (Line line : initial) tree.add(line);
    for (auto query : queries) {
        if (query.type == 0) tree.add({query.a, query.b});
        else std::printf("%lld\n", tree.minimum(query.a));
    }
}
