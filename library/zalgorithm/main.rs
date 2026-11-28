use std::io::{self, Write};

fn main() {
    let input = io::read_to_string(io::stdin()).unwrap();
    let mut out = io::BufWriter::new(io::stdout().lock());
    let s = input.trim().as_bytes();
    let n = s.len();
    let mut z = vec![0; n];
    z[0] = n;
    let (mut left, mut right) = (0, 0);
    for i in 1..n {
        if i < right {
            z[i] = z[i - left].min(right - i);
        }
        while i + z[i] < n && s[z[i]] == s[i + z[i]] {
            z[i] += 1;
        }
        if i + z[i] > right {
            left = i;
            right = i + z[i];
        }
    }
    for length in z {
        write!(out, "{length} ").unwrap();
    }
    writeln!(out).unwrap();
}
