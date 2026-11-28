update storage.buckets
set file_size_limit = 524288000
where id = 'tutorial-videos'
  and file_size_limit = 262144000;
