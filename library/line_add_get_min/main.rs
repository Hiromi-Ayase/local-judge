use std::io::{self, Write};

#[derive(Clone, Copy)]
struct Line(i64, i64);
impl Line {
    fn at(self, x: i64) -> i64 {
        self.0 * x + self.1
    }
}
enum Query {
    Add(Line),
    Get(i64),
}

fn main() {
    let input = io::read_to_string(io::stdin()).unwrap();
    let mut tokens = input.split_whitespace();
    let mut next = || tokens.next().unwrap().parse::<i64>().unwrap();
    let mut out = io::BufWriter::new(io::stdout().lock());
    let (n, q) = (next(), next());
    let mut operations = Vec::new();
    let mut xs = Vec::new();
    for _ in 0..n {
        operations.push(Query::Add(Line(next(), next())));
    }
    for _ in 0..q {
        if next() == 0 {
            operations.push(Query::Add(Line(next(), next())));
        } else {
            let x = next();
            xs.push(x);
            operations.push(Query::Get(x));
        }
    }
    xs.sort_unstable();
    xs.dedup();
    if xs.is_empty() {
        return;
    }
    let mut tree = vec![Line(0, i64::MAX); 4 * xs.len()];
    for query in operations {
        let (mut i, mut l, mut r) = (1, 0, xs.len());
        match query {
            Query::Add(mut line) => {
                while l < r {
                    let mid = (l + r) / 2;
                    // 中央で最小となる直線を残し、他方が勝てる側だけへ降りる。
                    if line.at(xs[mid]) < tree[i].at(xs[mid]) {
                        std::mem::swap(&mut line, &mut tree[i]);
                    }
                    if line.at(xs[l]) < tree[i].at(xs[l]) {
                        i *= 2;
                        r = mid;
                    } else if line.at(xs[r - 1]) < tree[i].at(xs[r - 1]) {
                        i = 2 * i + 1;
                        l = mid;
                    } else {
                        break;
                    }
                }
            }
            Query::Get(x) => {
                let mut best = i64::MAX;
                loop {
                    best = best.min(tree[i].at(x));
                    if r - l == 1 {
                        break;
                    }
                    let mid = (l + r) / 2;
                    if x < xs[mid] {
                        r = mid;
                        i *= 2;
                    } else {
                        l = mid;
                        i = 2 * i + 1;
                    }
                }
                writeln!(out, "{best}").unwrap();
            }
        }
    }
}
