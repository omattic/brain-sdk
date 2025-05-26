type S3Response = {
    success: boolean;
    ETag?: string;
    [key: string]: any;
};
type DaprStateResponse = {
    success: boolean;
    key?: string;
    [key: string]: any;
};
export declare function put(key: string, value: object): Promise<S3Response | DaprStateResponse>;
type GetOptions = {
    retry: number;
};
export declare function get(key: string, opts?: GetOptions): Promise<any>;
export {};
