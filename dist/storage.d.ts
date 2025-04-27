export declare function put(key: string, value: object): Promise<import("@aws-sdk/client-s3").PutObjectCommandOutput>;
type GetOptions = {
    retry: number;
};
export declare function get(key: string, opts?: GetOptions): Promise<any>;
export {};
