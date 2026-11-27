#include <cstdio>
#include <utility>
#include <vector>

int main() {
    int n, q;
    std::scanf("%d%d", &n, &q);
    int levels = 1;
    while ((1 << levels) < n) ++levels;
    // up[k][v] は v の 2^k 個上の祖先。根の親は根とする。
    std::vector<std::vector<int>> up(levels, std::vector<int>(n));
    std::vector<int> depth(n);
    for (int v = 1; v < n; ++v) {
        std::scanf("%d", &up[0][v]);
        depth[v] = depth[up[0][v]] + 1;
    }
    for (int k = 1; k < levels; ++k) {
        for (int v = 0; v < n; ++v) up[k][v] = up[k - 1][up[k - 1][v]];
    }
    while (q--) {
        int u, v;
        std::scanf("%d%d", &u, &v);
        if (depth[u] < depth[v]) std::swap(u, v);
        int difference = depth[u] - depth[v];
        for (int k = 0; k < levels; ++k) {
            if ((difference >> k) & 1) u = up[k][u];
        }
        if (u != v) {
            // 祖先が異なる間だけ二頂点を上げると、LCA の直下で止まる。
            for (int k = levels - 1; k >= 0; --k) {
                if (up[k][u] != up[k][v]) {
                    u = up[k][u];
                    v = up[k][v];
                }
            }
            u = up[0][u];
        }
        std::printf("%d\n", u);
    }
}
