export interface RepositoryMeta {
  url: string;
  directory: string;
}

export interface PackageMeta {
  name: string;
  version: string;
  repository: RepositoryMeta;
}
