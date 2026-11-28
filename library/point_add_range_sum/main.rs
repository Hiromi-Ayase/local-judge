use std::io::{self, Write};

// tree[i] は i で終わる長さ i & -i の区間の和。
fn prefix(tree: &[i64], mut i: usize) -> i64 {
    let mut sum = 0;
    while i > 0 {
        sum += tree[i];
        i &= i - 1;
    }
    sum
}

fn main() {
    let input = io::read_to_string(io::stdin()).unwrap();
    let mut tokens = input.split_whitespace();
    let mut next = || tokens.next().unwrap().parse::<i64>().unwrap();
    let mut out = io::BufWriter::new(io::stdout().lock());
    let n = next() as usize;
    let q = next();
    let mut tree = vec![0; n + 1];
    for i in 1..=n {
        tree[i] += next();
        let p = i + (i & i.wrapping_neg());
        if p <= n {
            tree[p] += tree[i];
        }
    }
    for _ in 0..q {
        let kind = next();
        let a = next() as usize;
        let b = next();
        if kind == 0 {
            let mut i = a + 1;
            while i <= n {
                tree[i] += b;
                i += i & i.wrapping_neg();
            }
        } else {
            writeln!(out, "{}", prefix(&tree, b as usize) - prefix(&tree, a)).unwrap();
        }
    }
}
