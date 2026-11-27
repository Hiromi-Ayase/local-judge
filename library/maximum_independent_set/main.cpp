#include <cstdio>
#include <vector>

using Mask = unsigned long long;
int size_of(Mask s) { return __builtin_popcountll(s); }

int main() {
    int n, m;
    std::scanf("%d%d", &n, &m);
    std::vector<Mask> neighbors(n);
    for (int e = 0; e < m; ++e) {
        int u, v;
        std::scanf("%d%d", &u, &v);
        neighbors[u] |= 1ULL << v;
        neighbors[v] |= 1ULL << u;
    }

    // 左半分の各部分集合 s に対し、その中で最大の独立集合を覚える。
    int middle = n / 2;
    int left_count = 1 << middle;
    std::vector<int> best(left_count);
    for (int s = 1; s < left_count; ++s) {
        int v = __builtin_ctz(s), bit = 1 << v, rest = s ^ bit;
        int skip = best[rest];
        int take = bit | best[rest & ~neighbors[v]];
        best[s] = size_of(take) > size_of(skip) ? take : skip;
    }

    // 右側では独立集合だけを列挙し、左側でまだ選べる頂点と組み合わせる。
    Mask answer = 0;
    auto search = [&](auto&& self, int v, Mask chosen, Mask allowed) -> void {
        if (v == n) {
            Mask candidate = chosen | best[allowed & (left_count - 1)];
            if (size_of(candidate) > size_of(answer)) answer = candidate;
            return;
        }
        self(self, v + 1, chosen, allowed);
        if (allowed & (1ULL << v))
            self(self, v + 1, chosen | (1ULL << v), allowed & ~neighbors[v]);
    };
    search(search, middle, 0, (1ULL << n) - 1);
    std::printf("%d\n", size_of(answer));
    for (int v = 0; v < n; ++v)
        if (answer & (1ULL << v)) std::printf("%d ", v);
    std::puts("");
}
