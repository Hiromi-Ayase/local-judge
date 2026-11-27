use std::io::{self, BufWriter, Read, Write};

fn main() {
    let mut input = String::new();
    io::stdin().read_to_string(&mut input).unwrap();
    let mut tokens = input.split_ascii_whitespace();
    let n: usize = tokens.next().unwrap().parse().unwrap();
    let q: usize = tokens.next().unwrap().parse().unwrap();
    // prefix[i] は先頭 i 個の和。合計には 64 ビット整数を使う。
    let mut prefix = vec![0_i64; n + 1];
    for i in 0..n {
        let value: i64 = tokens.next().unwrap().parse().unwrap();
        prefix[i + 1] = prefix[i] + value;
    }
    let mut out = BufWriter::new(io::stdout().lock());
    for _ in 0..q {
        let left: usize = tokens.next().unwrap().parse().unwrap();
        let right: usize = tokens.next().unwrap().parse().unwrap();
        writeln!(out, "{}", prefix[right] - prefix[left]).unwrap();
    }
}
