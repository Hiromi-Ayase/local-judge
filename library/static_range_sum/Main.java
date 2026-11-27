import java.io.BufferedWriter;
import java.io.IOException;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.util.StringTokenizer;

public class Main {
    public static void main(String[] args) throws IOException {
        String text = new String(System.in.readAllBytes(), StandardCharsets.US_ASCII);
        StringTokenizer input = new StringTokenizer(text);
        int n = Integer.parseInt(input.nextToken());
        int q = Integer.parseInt(input.nextToken());
        // prefix[i] は先頭 i 個の和。合計には long を使う。
        long[] prefix = new long[n + 1];
        for (int i = 0; i < n; i++) {
            prefix[i + 1] = prefix[i] + Integer.parseInt(input.nextToken());
        }
        BufferedWriter out = new BufferedWriter(new OutputStreamWriter(System.out));
        for (int i = 0; i < q; i++) {
            int left = Integer.parseInt(input.nextToken());
            int right = Integer.parseInt(input.nextToken());
            out.write(Long.toString(prefix[right] - prefix[left]));
            out.newLine();
        }
        out.flush();
    }
}
