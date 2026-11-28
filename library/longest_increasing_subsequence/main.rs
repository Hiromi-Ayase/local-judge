use std::io::{self, Write};

fn main() {
    let input = io::read_to_string(io::stdin()).unwrap();
    let mut tokens = input.split_whitespace();
    let mut next = || tokens.next().unwrap().parse::<i64>().unwrap();
    let mut out = io::BufWriter::new(io::stdout().lock());
    let n = next() as usize;
    let mut tails = Vec::new();
    let mut last = Vec::new();
    let mut previous = vec![None; n];
    for i in 0..n {
        let x = next();
        let k = tails.partition_point(|&y| y < x);
        if k > 0 {
            previous[i] = Some(last[k - 1]);
        }
        if k == tails.len() {
            tails.push(x);
            last.push(i);
        } else {
            tails[k] = x;
            last[k] = i;
        }
    }
    let mut path = Vec::new();
    let mut i = last.last().copied();
    while let Some(v) = i {
        path.push(v);
        i = previous[v];
    }
    writeln!(out, "{}", path.len()).unwrap();
    for v in path.into_iter().rev() {
        write!(out, "{v} ").unwrap();
    }
    writeln!(out).unwrap();
}
