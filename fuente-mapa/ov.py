import pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.compute as pc, pyarrow.parquet as pq, sys,time
s3=fs.S3FileSystem(anonymous=True,region='us-west-2')
B=(-70.640,-33.449,-70.595,-33.412)
for th,ty in [('transportation','segment'),('base','land_use'),('base','water'),('base','land'),('places','place'),('buildings','building')]:
    t=time.time()
    d=ds.dataset(f'overturemaps-us-west-2/release/2026-12-16.0/theme={th}/type={ty}/',filesystem=s3,format='parquet')
    f=(pc.field('bbox','xmin')<B[2])&(pc.field('bbox','xmax')>B[0])&(pc.field('bbox','ymin')<B[3])&(pc.field('bbox','ymax')>B[1])
    tb=d.to_table(filter=f); pq.write_table(tb,f'data/{ty}.parquet'); print(ty,tb.num_rows,round(time.time()-t),flush=True)
