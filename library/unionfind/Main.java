import java.io.BufferedWriter;
import java.io.IOException;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.util.StringTokenizer;

public class Main {
    static int find(int[] parent, int vertex) {
        // 根へ向かいながら、親を一段飛ばして経路を短くする。
        while (parent[vertex] != vertex) {
            parent[vertex] = parent[parent[vertex]];
            vertex = parent[vertex];
        }
        return vertex;
    }

    public static void main(String[] args) throws IOException {
        String text = new String(System.in.readAllBytes(), StandardCharsets.US_ASCII);
        StringTokenizer input = new StringTokenizer(text);
        int n = Integer.parseInt(input.nextToken());
        int q = Integer.parseInt(input.nextToken());
        int[] parent = new int[n];
        int[] size = new int[n];
        for (int i = 0; i < n; i++) {
            parent[i] = i;
            size[i] = 1;
        }
        BufferedWriter out = new BufferedWriter(new OutputStreamWriter(System.out));
        for (int i = 0; i < q; i++) {
            int kind = Integer.parseInt(input.nextToken());
            int u = find(parent, Integer.parseInt(input.nextToken()));
            int v = find(parent, Integer.parseInt(input.nextToken()));
            if (kind == 0) {
                if (u == v) continue;
                if (size[u] < size[v]) {
                    int temp = u;
                    u = v;
                    v = temp;
                }
                parent[v] = u; // 小さい集合を大きい集合につなぐ。
                size[u] += size[v];
            } else {
                out.write(u == v ? '1' : '0');
                out.newLine();
            }
        }
        out.flush();
    }
}
