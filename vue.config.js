'use strict'
const path = require('path')

function resolve(dir) {
  return path.join(__dirname, dir)
}

const CompressionPlugin = require('compression-webpack-plugin')
const pkg = require('./package.json')

const name = process.env.VUE_APP_TITLE || '医疗物资管理系统' // 网页标题

// const port = process.env.port || process.env.npm_config_port || 8100 // 端口
const port = process.env.VUE_APP_PORT || process.env.port || process.env.npm_config_port || 8100 // 端口

// vue.config.js 配置说明
//官方vue.config.js 参考文档 https://cli.vuejs.org/zh/config/#css-loaderoptions
// 这里只列一部分，具体配置参考文档
module.exports = {
  // 部署生产环境和开发环境下的URL。
  // 默认情况下，Vue CLI 会假设你的应用是被部署在一个域名的根路径上
  // 例如 https://www.spd.vip/。如果应用被部署在一个子路径上，你就需要用这个选项指定这个子路径。例如，如果你的应用被部署在 https://www.spd.vip/admin/，则设置 baseUrl 为 /admin/。
  publicPath: process.env.NODE_ENV === "production" ? "/" : "/",
  // 在npm run build 或 yarn build 时 ，生成文件的目录名称（要和baseUrl的生产环境路径一致）（默认dist）
  outputDir: 'dist',
  // 用于放置生成的静态资源 (js、css、img、fonts) 的；（项目打包之后，静态资源会放在这个文件夹下）
  assetsDir: 'static',
  // 是否开启eslint保存检测，有效值：ture | false | 'error'
  lintOnSave: process.env.NODE_ENV === 'development',
  // 如果你不需要生产环境的 source map，可以将其设置为 false 以加速生产环境构建。
  productionSourceMap: false,
  // three/examples/jsm 需经 babel，避免旧内核报语法错误
  transpileDependencies: ['three'],
  // webpack-dev-server 相关配置
  devServer: {
    host: '0.0.0.0',
    port: port,
    open: true,
    // HMR / sockjs 固定走前端端口，避免误连后端 8080 刷红错
    sockHost: 'localhost',
    sockPort: port,
    proxy: {
      // detail: https://cli.vuejs.org/config/#devserver-proxy
      [process.env.VUE_APP_BASE_API]: {
        target: `http://localhost:8080`,
        changeOrigin: true,
        ws: false, // API 不转发 websocket，防止 sockjs-node 误代理到 Java
        secure: false, // 如果是https接口，需要配置这个参数
        pathRewrite: {
          ['^' + process.env.VUE_APP_BASE_API]: ''
        },
        // 代理错误处理
        onError: (err, req, res) => {
          console.error('代理错误:', err.message);
        },
        // HIS 抓取/补全单段最长约 12 分钟，需大于 axios 单段超时，避免开发代理先断开
        timeout: 900000
      }
    },
    disableHostCheck: true
  },
  css: {
    loaderOptions: {
      sass: {
        sassOptions: { outputStyle: "expanded" }
      }
    }
  },
  configureWebpack: {
    name: name,
    devtool: '#eval-source-map',
    cache: false, // 禁用 webpack 缓存
    resolve: {
      alias: {
        '@': resolve('src')
      }
    },
    plugins: [
      // http://doc.spd.vip/ruoyi-vue/other/faq.html#使用gzip解压缩静态文件
      ...(process.env.NODE_ENV === 'production' ? [
        new CompressionPlugin({
          cache: false,                   // 不启用文件缓存
          test: /\.(js|css|html)?$/i,     // 压缩文件格式
          filename: '[path].gz[query]',   // 压缩后的文件名
          algorithm: 'gzip',              // 使用gzip压缩
          minRatio: 0.8                   // 压缩率小于1才会压缩
        })
      ] : [])
    ],
  },
  chainWebpack(config) {
    // 构建时写入前端版本与构建时间，供登录页/导航栏与后端对照
    config.plugin('define').tap((definitions) => {
      const env = definitions[0]['process.env'] || {}
      env.VUE_APP_VERSION = JSON.stringify(pkg.version || '')
      env.VUE_APP_BUILD_TIME = JSON.stringify(new Date().toISOString())
      definitions[0]['process.env'] = env
      return definitions
    })

    config.plugins.delete('preload') // TODO: need test
    config.plugins.delete('prefetch') // TODO: need test
    
    // 禁用 cache-loader 缓存以解决编译问题
    const rules = ['js', 'vue']
    rules.forEach(ruleName => {
      const rule = config.module.rule(ruleName)
      if (rule) {
        const uses = rule.uses
        if (uses.has('cache-loader')) {
          uses.delete('cache-loader')
        }
        // 也检查所有 use 链
        rule.uses.store.forEach((use, key) => {
          if (key.includes('cache-loader')) {
            uses.delete(key)
          }
        })
      }
    })

    // set svg-sprite-loader
    config.module
      .rule('svg')
      .exclude.add(resolve('src/assets/icons'))
      .end()
    config.module
      .rule('icons')
      .test(/\.svg$/)
      .include.add(resolve('src/assets/icons'))
      .end()
      .use('svg-sprite-loader')
      .loader('svg-sprite-loader')
      .options({
        symbolId: 'icon-[name]'
      })
      .end()

    config.when(process.env.NODE_ENV !== 'development', config => {
          config
            .plugin('ScriptExtHtmlWebpackPlugin')
            .after('html')
            .use('script-ext-html-webpack-plugin', [{
            // `runtime` must same as runtimeChunk name. default is `runtime`
              inline: /runtime\..*\.js$/
            }])
            .end()

          config.optimization.splitChunks({
            chunks: 'all',
            cacheGroups: {
              libs: {
                name: 'chunk-libs',
                test: /[\\/]node_modules[\\/]/,
                priority: 10,
                chunks: 'initial' // only package third parties that are initially dependent
              },
              elementUI: {
                name: 'chunk-elementUI', // split elementUI into a single package
                test: /[\\/]node_modules[\\/]_?element-ui(.*)/, // in order to adapt to cnpm
                priority: 20 // the weight needs to be larger than libs and app or it will be packaged into libs or app
              },
              commons: {
                name: 'chunk-commons',
                test: resolve('src/components'), // can customize your rules
                minChunks: 3, //  minimum common number
                priority: 5,
                reuseExistingChunk: true
              }
            }
          })

          config.optimization.runtimeChunk('single'),
          {
             from: path.resolve(__dirname, './public/robots.txt'), //防爬虫文件
             to: './' //到根目录下
          }
    })
  }
}
